/**
 * Note: Pre-request scripts run before the request is sent, so the response object is not yet available. For more information about pre-request scripts, please refer to the Write pre-request scripts - Postman documentation.
 * Note: Test cases should be written in the Post-response script tab, not in pre-request scripts. Pre-request scripts are meant for request preparation and setup only. For more information about writing tests, please refer to the Write tests - Postman documentation.
 */

const baseUrlVariable = pm.environment.get('api_base_url') ?? pm.variables.get('api_base_url');
if (baseUrlVariable) {
  const sanitizedBaseUrl = baseUrlVariable.replace(/\/$/, '');
  pm.request.url = `${sanitizedBaseUrl}/api/payments/confirm-intent`;
}

const correlationId = pm.variables.replaceIn('{{$guid}}');
pm.variables.set('confirmation_correlation_id', correlationId);
pm.request.headers.upsert({ key: 'x-request-id', value: correlationId });
pm.request.headers.upsert({ key: 'Content-Type', value: 'application/json' });

const paymentIntentId = pm.environment.get('payment_intent_id') ?? pm.variables.get('payment_intent_id');
if (!paymentIntentId) {
  throw new Error('Missing payment_intent_id. Run the create intent request first or set the variable manually.');
}

const payload = {
  paymentIntentId,
};

pm.request.body.update(JSON.stringify(payload, null, 2));
