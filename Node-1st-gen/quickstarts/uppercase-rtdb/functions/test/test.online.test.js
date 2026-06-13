const admin = require('firebase-admin');
const projectConfig = {
  projectId: 'my-project',
  databaseURL: 'https://my-project.firebaseio.com'
};
const test = require('firebase-functions-test')(projectConfig, './service-account-key.json');

describe('Cloud Functions', () => {
  let myFunctions;

  beforeAll(() => {
    myFunctions = require('../index');
  });

  afterAll(() => {
    test.cleanup();
    admin.database().ref('messages').remove();
  });

  describe('makeUpperCase', () => {
    it('should upper case input and write it to /uppercase', () => {
      const snap = test.database.makeDataSnapshot('input', 'messages/11111/original');
      const wrapped = test.wrap(myFunctions.makeUppercase);
      return wrapped(snap).then(() => {
        return admin.database().ref('messages/11111/uppercase').once('value').then((createdSnap) => {
          expect(createdSnap.val()).toBe('INPUT');
        });
      });
    });
  });

  describe('addMessage', () => {
    it('should return a 303 redirect', (done) => {
      const req = { query: {text: 'input'} };
      const res = {
        redirect: (code, url) => {
          expect(code).toBe(303);
          const expectedRef = new RegExp(projectConfig.databaseURL + '/messages/');
          expect(expectedRef.test(url)).toBe(true);
          done();
        }
      };

      myFunctions.addMessage(req, res);
    });
  });
});
