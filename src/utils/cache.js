'use strict';

const NodeCache = require('node-cache');

const cache = new NodeCache({ stdTTL: 300, checkperiod: 60 }); // default 5 min TTL

/**
 * Get cached value. Returns undefined on miss.
 * @param {string} key
 */
const get = (key) => cache.get(key);

/**
 * Set a value with optional TTL (seconds).
 * @param {string} key
 * @param {*} value
 * @param {number} [ttl] - seconds (uses default if omitted)
 */
const set = (key, value, ttl) =>
  ttl !== undefined ? cache.set(key, value, ttl) : cache.set(key, value);

/**
 * Delete a specific key.
 */
const del = (key) => cache.del(key);

/**
 * Delete all keys matching a prefix.
 */
const delByPrefix = (prefix) => {
  const keys = cache.keys().filter((k) => k.startsWith(prefix));
  if (keys.length) cache.del(keys);
};

/**
 * Flush entire cache.
 */
const flush = () => cache.flushAll();

/**
 * Wrap an async function with cache-aside logic.
 * @param {string} key
 * @param {Function} fn - async factory fn
 * @param {number} [ttl]
 */
const wrap = async (key, fn, ttl) => {
  const cached = get(key);
  if (cached !== undefined) return cached;
  const value = await fn();
  set(key, value, ttl);
  return value;
};

module.exports = { get, set, del, delByPrefix, flush, wrap };
