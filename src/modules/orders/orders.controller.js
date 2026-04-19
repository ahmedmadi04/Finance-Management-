'use strict';

const ordersService = require('./orders.service');
const { success, paginate } = require('../../utils/response');

const list = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, status } = req.query;
    const { data, count } = await ordersService.list(req.user.id, req.user.role, { page, limit, status });
    return paginate(res, data, count, page, limit);
  } catch (err) { next(err); }
};

const getOne = async (req, res, next) => {
  try {
    const order = await ordersService.getOne(req.params.id, req.user.id, req.user.role);
    return success(res, order);
  } catch (err) { next(err); }
};

const updateStatus = async (req, res, next) => {
  try {
    const order = await ordersService.updateStatus(req.params.id, req.body.status, req.user.id, req.user.role);
    return success(res, order, 'Order status updated');
  } catch (err) { next(err); }
};

module.exports = { list, getOne, updateStatus };
