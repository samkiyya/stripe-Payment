// Types from @postman/test-script-types-plugin are available

const readJson = () => {
  try {
    return pm.response.json();
  } catch (error) {
    return null;
  }
};

pm.test('Status code is 201 (Created)', () => {
  pm.response.to.have.status(201);
});

pm.test('Response time is under 1s', () => {
  pm.expect(pm.response.responseTime).to.be.below(1000);
});

pm.test('Response payload declares success', () => {
  const body = readJson();
  pm.expect(body).to.be.an('object');
  pm.expect(body).to.have.property('success', true);
  pm.expect(body).to.have.property('message').that.is.a('string').and.is.not.empty;
  pm.expect(body).to.have.property('data').that.is.an('object');
});

pm.test('PaymentIntent metadata is present and well-formed', () => {
  const body = readJson();
  pm.expect(body?.data).to.have.property('clientSecret').that.is.a('string').and.matches(/^pi_[^:]+_secret_[A-Za-z0-9]+$/);
  pm.expect(body.data).to.have.property('paymentIntentId').that.is.a('string').and.matches(/^pi_[A-Za-z0-9]+$/);
  pm.expect(body.data).to.have.property('amount').that.is.a('number').and.is.above(0);
  pm.expect(body.data).to.have.property('currency').that.is.a('string').and.has.lengthOf(3);
});

pm.test('Persist PaymentIntent details for follow-up requests', () => {
  const body = readJson();
  pm.environment.set('payment_intent_id', body?.data?.paymentIntentId ?? '');
  pm.environment.set('payment_client_secret', body?.data?.clientSecret ?? '');
});
