'use strict';

const txnService = require('./transactions.service');
const { success } = require('../../utils/response');

const transfer = async (req, res, next) => {
  try {
    const result = await txnService.transfer(req.user.id, req.body);
    return success(res, result, 'Transfer completed successfully');
  } catch (err) { next(err); }
};

const payForService = async (req, res, next) => {
  try {
    const { service_id, note } = req.body;
    const result = await txnService.payForService(req.user.id, service_id, note);
    return success(res, result, 'Payment successful');
  } catch (err) { next(err); }
};

const getOne = async (req, res, next) => {
  try {
    const txn = await txnService.getOne(req.user.id, req.params.id);
    return success(res, txn);
  } catch (err) { next(err); }
};

module.exports = { transfer, payForService, getOne };
