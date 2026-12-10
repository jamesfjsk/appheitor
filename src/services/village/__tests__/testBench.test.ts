import { expect, run, test } from '../../english/__tests__/harness';
import { testAccountEmail } from '../../testBench';

test('bancada só existe na conta de teste, em desenvolvimento', () => {
  expect(testAccountEmail('teste@flash.com', true, 'teste@flash.com')).toBe(true);
  expect(testAccountEmail('Teste@Flash.com', true, 'teste@flash.com')).toBe(true);
  expect(testAccountEmail('heitor@flash.com', true, 'teste@flash.com')).toBe(false);
  expect(testAccountEmail('teste@flash.com', false, 'teste@flash.com')).toBe(false);
  expect(testAccountEmail('', true, 'teste@flash.com')).toBe(false);
  expect(testAccountEmail('teste@flash.com', true, '')).toBe(false);
});

run();
