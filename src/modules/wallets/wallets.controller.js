'use strict';

const walletsService = require('./wallets.service');
const { success, paginate } = require('../../utils/response');

const getMyWallet = async (req, res, next) => {
  try {
    const wallet = await walletsService.getWallet(req.user.id);
    return success(res, wallet);
  } catch (err) { next(err); }
};

const deposit = async (req, res, next) => {
  try {
    const txn = await walletsService.deposit(req.user.id, req.body);
    return success(res, txn, 'Deposit successful');
  } catch (err) { next(err); }
};

const getTransactions = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, type, status } = req.query;
    const { data, count } = await walletsService.getTransactionHistory(req.user.id, { page, limit, type, status });
    return paginate(res, data, count, page, limit, 'Transactions retrieved');
  } catch (err) { next(err); }
};

module.exports = { getMyWallet, deposit, getTransactions };
