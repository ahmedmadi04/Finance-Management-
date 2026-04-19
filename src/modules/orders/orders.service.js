'use strict';

const supabase = require('../../config/db');

const list = async (userId, userRole, { page = 1, limit = 20, status }) => {
  let query = supabase
    .from('orders')
    .select('*, services(title, price, category), users!user_id(email, full_name)', { count: 'exact' });

  if (userRole !== 'admin') {
    query = query.eq('user_id', userId);
  }

  if (status) query = query.eq('status', status);

  const from = (page - 1) * limit;
  query = query.range(from, from + limit - 1).order('created_at', { ascending: false });

  const { data, count, error } = await query;
  if (error) throw error;
  return { data, count };
};

const getOne = async (orderId, userId, userRole) => {
  const { data, error } = await supabase
    .from('orders')
    .select('*, services(*), users!user_id(email, full_name), transactions(*)')
    .eq('id', orderId)
    .single();

  if (error || !data) {
    const err = new Error('Order not found');
    err.statusCode = 404;
    throw err;
  }

  if (userRole !== 'admin' && data.user_id !== userId) {
    const err = new Error('Forbidden');
    err.statusCode = 403;
    throw err;
  }

  return data;
};

const updateStatus = async (orderId, status, userId, userRole) => {
  const validStatuses = ['pending', 'in_progress', 'completed', 'cancelled', 'refunded'];
  if (!validStatuses.includes(status)) {
    const err = new Error('Invalid status');
    err.statusCode = 400;
    throw err;
  }

  // Verify provider owns the service in this order (or admin)
  if (userRole !== 'admin') {
    const { data: order } = await supabase
      .from('orders')
      .select('service_id, services!service_id(provider_id)')
      .eq('id', orderId)
      .single();

    if (!order || order.services.provider_id !== userId) {
      const err = new Error('Forbidden');
      err.statusCode = 403;
      throw err;
    }
  }

  const { data, error } = await supabase
    .from('orders')
    .update({ status })
    .eq('id', orderId)
    .select()
    .single();

  if (error) throw error;
  return data;
};

module.exports = { list, getOne, updateStatus };
