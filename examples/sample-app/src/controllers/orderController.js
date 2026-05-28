const orderService = require('../services/orderService');

function createOrder(user, order) {
  if (!user || !user.isAuthorized) {
    return { error: 'Usuário não autorizado.' };
  }
  try {
    const created = orderService.createOrder(user, order);
    return { success: true, order: created };
  } catch (err) {
    return { success: false, message: err.message };
  }
}

module.exports = { createOrder };
