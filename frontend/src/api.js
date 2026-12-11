
export const getToken = () =>
  sessionStorage.getItem('clientflow_token') || ''

export const saveToken = (token) =>
  sessionStorage.setItem('clientflow_token', token)

export const clearToken = () =>
  sessionStorage.removeItem('clientflow_token')

async function request(path, options = {}, isPublic = false) {
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  }

  if (!isPublic) {
    headers.Authorization = `Bearer ${getToken()}`
  }

  const response = await fetch(`/api${path}`, {
    ...options,
    headers,
  })

  const data = await response.json()

  if (!response.ok) {
    const message = typeof data.detail === 'string'
      ? data.detail
      : JSON.stringify(data.detail || 'Request failed')

    throw new Error(message)
  }

  return data
}

export const api = {
  list: () => request('/proposals'),

  get: (id) => request(`/proposals/${id}`),

  create: (data) =>
    request('/proposals', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id, data) =>
    request(`/proposals/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  remove: (id) =>
    request(`/proposals/${id}`, {
      method: 'DELETE',
    }),

  publish: (id) =>
    request(`/proposals/${id}/publish`, {
      method: 'POST',
    }),

  addMilestone: (id, data) =>
    request(`/proposals/${id}/milestones`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateMilestone: (id, status) =>
    request(`/milestones/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  getPublic: (token) =>
    request(`/public/proposals/${token}`, {}, true),

  decide: (token, decision, feedback) =>
    request(
      `/public/proposals/${token}/decision`,
      {
        method: 'POST',
        body: JSON.stringify({ decision, feedback }),
      },
      true
    ),
}
