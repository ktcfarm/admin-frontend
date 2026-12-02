export const queryKeys = {
  auth: {
    all: ['auth'],
    me: () => ['auth', 'me'],
    session: () => ['auth', 'session']
  },
  dashboard: {
    all: ['dashboard'],
    summary: (filters = {}) => ['dashboard', 'summary', filters]
  },
  hubs: {
    all: ['hubs'],
    lists: () => ['hubs', 'list'],
    list: (filters = {}) => ['hubs', 'list', filters],
    details: () => ['hubs', 'detail'],
    detail: (id) => ['hubs', 'detail', id],
    staff: (hubId) => ['hubs', 'staff', hubId],
    staffCandidates: (search = '') => ['hubs', 'staff-candidates', search]
  },
  crops: {
    all: ['crops'],
    meta: () => ['crops', 'meta'],
    categories: (filters = {}) => ['crops', 'categories', filters],
    categoryDetail: (id) => ['crops', 'category-detail', id],
    lists: () => ['crops', 'list'],
    list: (filters = {}) => ['crops', 'list', filters],
    details: () => ['crops', 'detail'],
    detail: (id) => ['crops', 'detail', id],
    varieties: (filters = {}) => ['crops', 'varieties', filters],
    varietyDetail: (id) => ['crops', 'variety-detail', id],
    lots: (filters = {}) => ['crops', 'lots', filters],
    reviews: (filters = {}) => ['crops', 'reviews', filters]
  },
  pricing: {
    all: ['pricing'],
    rates: (filters = {}) => ['pricing', 'rates', filters],
    detail: (id) => ['pricing', 'detail', id],
    resolve: (params = {}) => ['pricing', 'resolve', params],
    categories: () => ['pricing', 'categories'],
    crops: (categoryId = '') => ['pricing', 'crops', categoryId],
    varieties: () => ['pricing', 'varieties'],
    hubs: () => ['pricing', 'hubs'],
    mandiRates: (filters = {}) => ['pricing', 'mandi-rates', filters],
    hubRates: (hubId, filters = {}) => ['pricing', 'hub-rates', hubId, filters]
  },
  orders: {
    all: ['orders'],
    lists: () => ['orders', 'list'],
    list: (filters = {}) => ['orders', 'list', filters],
    details: () => ['orders', 'detail'],
    detail: (id) => ['orders', 'detail', id]
  },
  kyc: {
    all: ['kyc'],
    lists: () => ['kyc', 'list'],
    list: (filters = {}) => ['kyc', 'list', filters],
    details: () => ['kyc', 'detail'],
    detail: (id) => ['kyc', 'detail', id]
  },
  farmers: {
    all: ['farmers'],
    lists: () => ['farmers', 'list'],
    list: (filters = {}) => ['farmers', 'list', filters],
    details: () => ['farmers', 'detail'],
    detail: (id) => ['farmers', 'detail', id]
  },
  intake: {
    all: ['intake'],
    tokens: (filters = {}) => ['intake', 'tokens', filters],
    grns: (filters = {}) => ['intake', 'grns', filters]
  },
  payouts: {
    all: ['payouts'],
    list: (filters = {}) => ['payouts', 'list', filters]
  },
  finance: {
    all: ['finance'],
    ledgers: (filters = {}) => ['finance', 'ledgers', filters],
    payouts: (filters = {}) => ['finance', 'payouts', filters],
    charges: (filters = {}) => ['finance', 'charges', filters]
  },
  disputes: {
    all: ['disputes'],
    lists: () => ['disputes', 'list'],
    list: (filters = {}) => ['disputes', 'list', filters],
    detail: (id) => ['disputes', 'detail', id]
  },
  support: {
    all: ['support'],
    lists: () => ['support', 'list'],
    list: (filters = {}) => ['support', 'list', filters]
  }
};

export default queryKeys;
