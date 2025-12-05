const { auth } = require('../lib/auth');
(async () => {
  try {
    await auth.api.signUpEmail({
      body: { name: 'Test', email: 'test@madservices.pro', password: 'Password123!' },
    });
    console.log('ok');
  } catch (err) {
    console.error(err);
  }
})();
