// Types from @postman/test-script-types-plugin are available

const readJson = () => {
  try {
    return pm.response.json();
  } catch (error) {
    return null;
  }
};

pm.test('Status code is 200 (OK)', () => {
  pm.response.to.have.status(200);
});

pm.test('Response time is under 1s', () => {
  pm.expect(pm.response.responseTime).to.be.below(1000);
});

pm.test('Payload shape is valid', () => {
  const body = readJson();
  pm.expect(body).to.be.an('object');
  pm.expect(body).to.have.property('success', true);
  pm.expect(body).to.have.property('data').that.is.an('object');
  pm.expect(body.data).to.have.property('paymentIntentId').that.is.a('string').and.matches(/^pi_[A-Za-z0-9]+$/);
  pm.expect(body.data).to.have.property('status').that.is.a('string');
});

pm.test('Persist confirmation status', () => {
  const body = readJson();
  pm.environment.set('payment_intent_status', body?.data?.status ?? '');
});
