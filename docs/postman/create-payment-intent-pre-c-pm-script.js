/**
 * Note: Pre-request scripts run before the request is sent, so the response object is not yet available. For more information about pre-request scripts, please refer to the Write pre-request scripts - Postman documentation.
 * Note: Test cases should be written in the Post-response script tab, not in pre-request scripts. Pre-request scripts are meant for request preparation and setup only. For more information about writing tests, please refer to the Write tests - Postman documentation.
 */

const baseUrlVariable = pm.environment.get('api_base_url') ?? pm.variables.get('api_base_url');
if (baseUrlVariable) {
  const sanitizedBaseUrl = baseUrlVariable.replace(/\/$/, '');
  pm.request.url = `${sanitizedBaseUrl}/api/payments/create-intent`;
}

const correlationId = pm.variables.replaceIn('{{$guid}}');
pm.variables.set('payment_correlation_id', correlationId);
pm.request.headers.upsert({ key: 'x-request-id', value: correlationId });

const catalogItemId = pm.environment.get('catalog_item_id') ?? pm.variables.get('catalog_item_id') ?? 'basic_plan';
const catalogQuantityValue = Number(pm.environment.get('catalog_quantity') ?? pm.variables.get('catalog_quantity') ?? 1);
const quantity = Number.isFinite(catalogQuantityValue) && catalogQuantityValue > 0 ? catalogQuantityValue : 1;

const payload = {
  items: [
    {
      id: catalogItemId,
      quantity,
    },
  ],
};

const customerEmail = pm.environment.get('customer_email') ?? pm.variables.get('customer_email');
if (customerEmail) {
  payload.customerEmail = customerEmail;
}

pm.request.body.update(JSON.stringify(payload, null, 2));
pm.request.headers.upsert({ key: 'Content-Type', value: 'application/json' });
