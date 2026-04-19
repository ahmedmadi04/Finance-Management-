'use strict';

const subsService = require('./subscriptions.service');
const { success } = require('../../utils/response');

const getPlans = async (req, res, next) => {
  try {
    const plans = await subsService.getPlans();
    return success(res, plans, 'Subscription plans');
  } catch (err) { next(err); }
};

const subscribe = async (req, res, next) => {
  try {
    const result = await subsService.subscribe(req.user.id, req.body.plan_id);
    return success(res, result, 'Subscription activated');
  } catch (err) { next(err); }
};

const getMySubscription = async (req, res, next) => {
  try {
    const sub = await subsService.getMySubscription(req.user.id);
    return success(res, sub, sub ? 'Active subscription' : 'No active subscription');
  } catch (err) { next(err); }
};

module.exports = { getPlans, subscribe, getMySubscription };
