'use strict';

const notifService = require('./notifications.service');
const { success, paginate } = require('../../utils/response');

const list = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, is_read } = req.query;
    const { data, count } = await notifService.list(req.user.id, { page, limit, is_read });
    return paginate(res, data, count, page, limit);
  } catch (err) { next(err); }
};

const markRead = async (req, res, next) => {
  try {
    const notif = await notifService.markRead(req.params.id, req.user.id);
    return success(res, notif, 'Marked as read');
  } catch (err) { next(err); }
};

const markAllRead = async (req, res, next) => {
  try {
    await notifService.markAllRead(req.user.id);
    return success(res, null, 'All notifications marked as read');
  } catch (err) { next(err); }
};

const getUnreadCount = async (req, res, next) => {
  try {
    const count = await notifService.getUnreadCount(req.user.id);
    return success(res, { count });
  } catch (err) { next(err); }
};

module.exports = { list, markRead, markAllRead, getUnreadCount };
