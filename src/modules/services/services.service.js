'use strict';

const supabase = require('../../config/db');
const cache = require('../../utils/cache');

const CACHE_PREFIX = 'services:';
const CACHE_TTL = 300; // 5 min

const list = async ({ page = 1, limit = 20, category, search, provider_id }) => {
  const cacheKey = `${CACHE_PREFIX}list:${page}:${limit}:${category || ''}:${search || ''}:${provider_id || ''}`;

  return cache.wrap(cacheKey, async () => {
    let query = supabase
      .from('services')
      .select('id, title, description, price, category, is_active, provider_id, created_at, users!provider_id(full_name, email)', { count: 'exact' })
      .eq('is_active', true);

    if (category) query = query.eq('category', category);
    if (search) query = query.ilike('title', `%${search}%`);
    if (provider_id) query = query.eq('provider_id', provider_id);

    const from = (page - 1) * limit;
    query = query.range(from, from + limit - 1).order('created_at', { ascending: false });

    const { data, count, error } = await query;
    if (error) throw error;
    return { data, count };
  }, CACHE_TTL);
};

const getOne = async (id) => {
  const { data, error } = await supabase
    .from('services')
    .select('*, users!provider_id(full_name, email, avatar_url)')
    .eq('id', id)
    .single();

  if (error || !data) {
    const err = new Error('Service not found');
    err.statusCode = 404;
    throw err;
  }
  return data;
};

const create = async (providerId, body) => {
  const { data, error } = await supabase
    .from('services')
    .insert({ ...body, provider_id: providerId, is_active: true })
    .select()
    .single();

  if (error) throw error;
  cache.delByPrefix(CACHE_PREFIX);
  return data;
};

const update = async (serviceId, userId, userRole, body) => {
  // Verify ownership (or admin)
  const { data: service } = await supabase
    .from('services')
    .select('provider_id')
    .eq('id', serviceId)
    .single();

  if (!service) {
    const err = new Error('Service not found');
    err.statusCode = 404;
    throw err;
  }

  if (userRole !== 'admin' && service.provider_id !== userId) {
    const err = new Error('Forbidden');
    err.statusCode = 403;
    throw err;
  }

  const { data, error } = await supabase
    .from('services')
    .update(body)
    .eq('id', serviceId)
    .select()
    .single();

  if (error) throw error;
  cache.delByPrefix(CACHE_PREFIX);
  return data;
};

const remove = async (serviceId, userId, userRole) => {
  const { data: service } = await supabase
    .from('services')
    .select('provider_id')
    .eq('id', serviceId)
    .single();

  if (!service) {
    const err = new Error('Service not found');
    err.statusCode = 404;
    throw err;
  }

  if (userRole !== 'admin' && service.provider_id !== userId) {
    const err = new Error('Forbidden');
    err.statusCode = 403;
    throw err;
  }

  const { error } = await supabase.from('services').delete().eq('id', serviceId);
  if (error) throw error;
  cache.delByPrefix(CACHE_PREFIX);
};

module.exports = { list, getOne, create, update, remove };
