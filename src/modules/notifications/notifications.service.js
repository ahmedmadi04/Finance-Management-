'use strict';

const supabase = require('../../config/db');

const create = async (userId, type, title, body) => {
  const { data, error } = await supabase
    .from('notifications')
    .insert({ user_id: userId, type, title, body, is_read: false })
    .select()
    .single();

  if (error) {
    // Non-critical — don't propagate
    console.error('Notification create error:', error);
    return null;
  }
  return data;
};

const list = async (userId, { page = 1, limit = 20, is_read }) => {
  let query = supabase
    .from('notifications')
    .select('*', { count: 'exact' })
    .eq('user_id', userId);

  if (is_read !== undefined) query = query.eq('is_read', is_read === 'true');

  const from = (page - 1) * limit;
  query = query.range(from, from + limit - 1).order('created_at', { ascending: false });

  const { data, count, error } = await query;
  if (error) throw error;
  return { data, count };
};

const markRead = async (notificationId, userId) => {
  const { data, error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('id', notificationId)
    .eq('user_id', userId)
    .select()
    .single();

  if (error || !data) {
    const err = new Error('Notification not found');
    err.statusCode = 404;
    throw err;
  }
  return data;
};

const markAllRead = async (userId) => {
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('user_id', userId)
    .eq('is_read', false);

  if (error) throw error;
};

const getUnreadCount = async (userId) => {
  const { count, error } = await supabase
    .from('notifications')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('is_read', false);

  if (error) throw error;
  return count || 0;
};

module.exports = { create, list, markRead, markAllRead, getUnreadCount };
