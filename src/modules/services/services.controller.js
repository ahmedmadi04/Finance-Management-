'use strict';

const svcService = require('./services.service');
const { success, created, paginate } = require('../../utils/response');

const list = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, category, search, provider_id } = req.query;
    const { data, count } = await svcService.list({ page, limit, category, search, provider_id });
    return paginate(res, data, count, page, limit);
  } catch (err) { next(err); }
};

const getOne = async (req, res, next) => {
  try {
    const svc = await svcService.getOne(req.params.id);
    return success(res, svc);
  } catch (err) { next(err); }
};

const create = async (req, res, next) => {
  try {
    const svc = await svcService.create(req.user.id, req.body);
    return created(res, svc, 'Service created');
  } catch (err) { next(err); }
};

const update = async (req, res, next) => {
  try {
    const svc = await svcService.update(req.params.id, req.user.id, req.user.role, req.body);
    return success(res, svc, 'Service updated');
  } catch (err) { next(err); }
};

const remove = async (req, res, next) => {
  try {
    await svcService.remove(req.params.id, req.user.id, req.user.role);
    return success(res, null, 'Service deleted');
  } catch (err) { next(err); }
};

module.exports = { list, getOne, create, update, remove };
