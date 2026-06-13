const {logger} = require("firebase-functions");
const test = require('firebase-functions-test')();
const admin = require('firebase-admin');

describe('Cloud Functions', () => {
  let myFunctions, adminInitStub;

  beforeAll(() => {
    adminInitStub = jest.spyOn(admin, 'initializeApp').mockImplementation(() => {});
    myFunctions = require('../index');
  });

  afterAll(() => {
    adminInitStub.mockRestore();
    test.cleanup();
  });

  describe('makeUpperCase', () => {
    it('should upper case input and write it to /uppercase', () => {
      const childParam = 'uppercase';
      const setParam = 'INPUT';
      
      const setStub = jest.fn().mockImplementation((val) => val === setParam ? true : undefined);
      const childStub = jest.fn().mockImplementation((path) => path === childParam ? { set: setStub } : undefined);
      
      const snap = {
        val: () => 'input',
        ref: {
          parent: {
            child: childStub,
          }
        }
      };
      
      const wrapped = test.wrap(myFunctions.makeUppercase);
      return wrapped(snap).then(makeUppercaseResult => {
        expect(makeUppercaseResult).toBe(true);
      });
    });
  });

  describe('addMessage', () => {
    let oldDatabase;
    beforeAll(() => {
      oldDatabase = admin.database;
    });

    afterAll(() => {
      admin.database = oldDatabase;
    });

    it('should return a 303 redirect', (done) => {
      const refParam = '/messages';
      const pushParam = { original: 'input' };
      
      const pushStub = jest.fn().mockImplementation((val) => val.original === pushParam.original ? Promise.resolve({ ref: 'new_ref' }) : undefined);
      const refStub = jest.fn().mockImplementation((path) => path === refParam ? { push: pushStub } : undefined);
      const databaseStub = jest.fn().mockReturnValue({ ref: refStub });

      jest.spyOn(admin, 'database', 'get').mockReturnValue(databaseStub);

      const req = { query: {text: 'input'} };
      const res = {
        redirect: (code, url) => {
          expect(code).toBe(303);
          expect(url).toBe('new_ref');
          done();
        }
      };

      myFunctions.addMessage(req, res);
    });
  });
});
