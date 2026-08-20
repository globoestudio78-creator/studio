import express from 'express';
import { createServer as createViteServer } from 'vite';
import { createClient } from '@supabase/supabase-js';
import path from 'path';
import { fileURLToPath } from 'url';
import 'dotenv/config';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SECRET_KEY! // chave secreta: só usar no servidor, nunca no frontend
);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // --- API ROUTES ---

  // Simple Auth (In a real app, use sessions/JWT)
  app.post('/api/auth/login', async (req, res) => {
    const { email } = req.body;
    const { data: user } = await supabase.from('users').select('*').eq('email', email).maybeSingle();

    if (user) {
      res.json(user);
    } else {
      // Auto-register as teacher for demo purposes
      const uid = 'u-' + Math.random().toString(36).substr(2, 9);
      const newUser = { uid, email, displayName: email.split('@')[0], role: 'teacher' };
      await supabase.from('users').insert(newUser);
      res.json(newUser);
    }
  });

  // Get Schedules
  app.get('/api/schedules', async (req, res) => {
    const { teacherId } = req.query;
    let query = supabase.from('schedules').select('*').order('date', { ascending: false }).order('startTime', { ascending: true });

    if (teacherId) {
      query = query.eq('teacherId', teacherId as string);
    }

    const { data, error } = await query;
    if (error) return res.status(500).json({ error: error.message });
    res.json(data);
  });

  // Create Schedule
  app.post('/api/schedules', async (req, res) => {
    const { date, startTime, endTime, subject, room, teacherId, teacherName } = req.body;
    const { data, error } = await supabase
      .from('schedules')
      .insert({ date, startTime, endTime, subject, room, teacherId, teacherName, status: 'pending' })
      .select('id')
      .single();

    if (error) return res.status(500).json({ error: error.message });
    res.json({ id: data.id, status: 'success' });
  });

  // Update Status
  app.patch('/api/schedules/:id', async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    const { error } = await supabase
      .from('schedules')
      .update({ status, updatedAt: new Date().toISOString() })
      .eq('id', id);

    if (error) return res.status(500).json({ error: error.message });
    res.json({ status: 'success' });
  });

  // Delete Schedule
  app.delete('/api/schedules/:id', async (req, res) => {
    const { id } = req.params;
    const { error } = await supabase.from('schedules').delete().eq('id', id);
    if (error) return res.status(500).json({ error: error.message });
    res.json({ status: 'success' });
  });

  // Get Stats
  app.get('/api/stats', async (req, res) => {
    const { data, error } = await supabase.from('schedules').select('status');
    if (error) return res.status(500).json({ error: error.message });

    const stats = {
      total: data.length,
      confirmed: data.filter(s => s.status === 'confirmed').length,
      absent: data.filter(s => s.status === 'absent').length,
      pending: data.filter(s => s.status === 'pending').length,
    };
    res.json(stats);
  });

  // Get Teachers
  app.get('/api/teachers', async (req, res) => {
    const { data, error } = await supabase.from('users').select('*').eq('role', 'teacher');
    if (error) return res.status(500).json({ error: error.message });
    res.json(data);
  });

  // --- LAB BOOKINGS ---
  app.get('/api/labs/bookings', async (req, res) => {
    const { data, error } = await supabase
      .from('lab_bookings')
      .select('*')
      .order('date', { ascending: false })
      .order('startTime', { ascending: true });

    if (error) return res.status(500).json({ error: error.message });
    res.json(data);
  });

  app.post('/api/labs/bookings', async (req, res) => {
    const { labId, teacherId, teacherName, date, startTime, endTime } = req.body;
    const { error } = await supabase
      .from('lab_bookings')
      .insert({ labId, teacherId, teacherName, date, startTime, endTime });

    if (error) return res.status(500).json({ error: error.message });
    res.json({ status: 'success' });
  });

  // --- CERTIFICATES ---
  app.get('/api/certificates', async (req, res) => {
    const { data, error } = await supabase
      .from('certificates')
      .select('*')
      .order('createdAt', { ascending: false });

    if (error) return res.status(500).json({ error: error.message });
    res.json(data);
  });

  app.post('/api/certificates', async (req, res) => {
    const { teacherId, teacherName, date, reason } = req.body;
    const { error } = await supabase
      .from('certificates')
      .insert({ teacherId, teacherName, date, reason });

    if (error) return res.status(500).json({ error: error.message });
    res.json({ status: 'success' });
  });

  app.patch('/api/certificates/:id/approve', async (req, res) => {
    const { id } = req.params;
    const { data: cert } = await supabase.from('certificates').select('*').eq('id', id).maybeSingle();

    if (cert) {
      // 1. Approve certificate
      await supabase.from('certificates').update({ status: 'approved' }).eq('id', id);

      // 2. Automatically mark schedules as "vaga" (vacant) for that teacher on that date
      await supabase
        .from('schedules')
        .update({ status: 'vaga' })
        .eq('teacherId', cert.teacherId)
        .eq('date', cert.date);

      res.json({ status: 'success' });
    } else {
      res.status(404).json({ error: 'Not found' });
    }
  });

  // --- VITE MIDDLEWARE ---
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.join(__dirname, 'dist/index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
}

startServer();
