'use strict';

const usersService = require('./users.service');
const { success, notFound, badRequest } = require('../../utils/response');

const getMe = async (req, res, next) => {
  try {
    const user = await usersService.getMe(req.user.id);
    return success(res, user);
  } catch (err) { next(err); }
};

const updateMe = async (req, res, next) => {
  try {
    const user = await usersService.updateMe(req.user.id, req.body);
    return success(res, user, 'Profile updated');
  } catch (err) { next(err); }
};

const listUsers = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, role, search } = req.query;
    const { data, count } = await usersService.listUsers({ page, limit, role, search });
    const totalPages = Math.ceil(count / limit);
    return success(res, data, 'Users retrieved', 200, { page: +page, limit: +limit, total: count, totalPages });
  } catch (err) { next(err); }
};

const assignRole = async (req, res, next) => {
  try {
    const user = await usersService.assignRole(req.params.id, req.body.role);
    return success(res, user, 'Role assigned');
  } catch (err) { next(err); }
};

const toggleUser = async (req, res, next) => {
  try {
    const { is_active } = req.body;
    const user = await usersService.toggleUser(req.params.id, is_active);
    return success(res, user, `User ${is_active ? 'activated' : 'deactivated'}`);
  } catch (err) { next(err); }
};

module.exports = { getMe, updateMe, listUsers, assignRole, toggleUser };
