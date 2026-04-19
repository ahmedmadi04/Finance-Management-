'use strict';

const supabase = require('../../config/db');

const getMe = async (userId) => {
  const { data, error } = await supabase
    .from('users')
    .select('id, email, full_name, role, oauth_provider, is_active, created_at')
    .eq('id', userId)
    .single();
  if (error) throw error;
  return data;
};

const updateMe = async (userId, updates) => {
  const allowedFields = ['full_name', 'avatar_url'];
  const filtered = Object.fromEntries(
    Object.entries(updates).filter(([k]) => allowedFields.includes(k))
  );

  const { data, error } = await supabase
    .from('users')
    .update(filtered)
    .eq('id', userId)
    .select('id, email, full_name, role, avatar_url')
    .single();
  if (error) throw error;
  return data;
};

const listUsers = async ({ page = 1, limit = 20, role, search }) => {
  let query = supabase
    .from('users')
    .select('id, email, full_name, role, is_active, created_at', { count: 'exact' });

  if (role) query = query.eq('role', role);
  if (search) query = query.ilike('email', `%${search}%`);

  const from = (page - 1) * limit;
  query = query.range(from, from + limit - 1).order('created_at', { ascending: false });

  const { data, count, error } = await query;
  if (error) throw error;
  return { data, count };
};

const assignRole = async (userId, role) => {
  const validRoles = ['user', 'service_provider', 'admin'];
  if (!validRoles.includes(role)) {
    const err = new Error('Invalid role');
    err.statusCode = 400;
    throw err;
  }

  const { data, error } = await supabase
    .from('users')
    .update({ role })
    .eq('id', userId)
    .select('id, email, role')
    .single();

  if (error) throw error;
  return data;
};

const toggleUser = async (userId, is_active) => {
  const { data, error } = await supabase
    .from('users')
    .update({ is_active })
    .eq('id', userId)
    .select('id, email, is_active')
    .single();
  if (error) throw error;
  return data;
};

module.exports = { getMe, updateMe, listUsers, assignRole, toggleUser };
