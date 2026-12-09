process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'secreto-solo-para-tests-con-mas-de-32-caracteres';
process.env.DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? 'postgresql://app:app@localhost:15432/tasks_test';

// Seguro: los tests borran datos, así que solo corren contra una base "_test"
if (!/_test(\?|$)/.test(process.env.DATABASE_URL)) {
  throw new Error('Los tests solo pueden usar una base de datos que termine en _test');
}
