(function () {
  var config = window.FIREBASE_CONFIG;
  var hasConfig = config && ['apiKey', 'authDomain', 'projectId', 'appId'].every(function (key) {
    return typeof config[key] === 'string' && config[key].trim() !== '';
  });

  if (!hasConfig || !window.firebase || !window.firebase.firestore) {
    window.siteFirebaseReady = Promise.resolve(null);
    return;
  }

  try {
    if (!window.firebase.apps.length) window.firebase.initializeApp(config);
    var db = window.firebase.firestore();
    window.siteFirebaseReady = db.enablePersistence({ synchronizeTabs: true })
      .catch(function (error) {
        console.warn('Firestore offline persistence is unavailable in this browser.', error);
      })
      .then(function () {
        return {
          db: db,
          loadPublished: function (collectionName) {
            return db.collection(collectionName).where('published', '==', true).get()
              .then(function (snapshot) {
                return snapshot.docs.map(function (document) {
                  return Object.assign({}, document.data(), { id: document.id });
                });
              });
          }
        };
      });
  } catch (error) {
    console.warn('Firebase could not be initialized; the site will use its local content.', error);
    window.siteFirebaseReady = Promise.resolve(null);
  }
}());
