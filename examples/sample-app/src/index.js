const orderController = require('./controllers/orderController');

const user = { id: 'u123', isAuthorized: true };
const order = {
  id: 'o901',
  items: [{ productId: 'p1', quantity: 2 }],
  total: 120.0
};

console.log('Criando pedido para usuário autorizado...');
const result = orderController.createOrder(user, order);
console.log(result);
