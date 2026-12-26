process.env.QUICK_CALL_CONFIG = JSON.stringify({
  ORG: 'https://api.calendly.com/organizations/testorg',
  EVENT: 'https://api.calendly.com/event_types/testtype',
  URL_BOOK: 'https://calendly.com/d/test/quick-call',
  SALES: ['PNfirst', 'PNsecond'], MAIN:'PNmain',
  HOSTS: {
    'https://api.calendly.com/users/first': {first:'Alex',email:'alex@example.test'},
    'https://api.calendly.com/users/second': {first:'Pat',email:'pat@example.test'}
  }
})
