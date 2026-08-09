export const friendlyAuthError = (error) => {
  const code = error?.code || ''
  switch (code) {
    case 'auth/email-already-in-use':
      return 'This email is already registered. Try logging in instead.'
    case 'auth/invalid-email':
      return 'Please enter a valid email address.'
    case 'auth/weak-password':
      return 'Password must be at least 6 characters.'
    case 'auth/user-not-found':
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
      return 'Incorrect email or password.'
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.'
    case 'auth/network-request-failed':
      return 'Network error. Check your internet connection.'
    case 'auth/popup-closed-by-user':
      return 'Sign-in was cancelled.'
    default:
      return error?.message || 'Something went wrong. Please try again.'
  }
}

export const friendlyFirestoreError = (error) => {
  const code = error?.code || ''
  if (code === 'permission-denied') {
    return 'You do not have permission to do that. If this keeps happening, contact support.'
  }
  if (code === 'not-found') return 'That record no longer exists.'
  if (code === 'unavailable') return 'The service is temporarily unavailable. Please retry.'
  return error?.message || 'Something went wrong while saving. Please try again.'
}

export const friendlyStorageError = (error) => {
  const code = error?.code || ''
  if (code === 'storage/unauthorized') {
    return 'You do not have permission to upload files here.'
  }
  if (code === 'storage/quota-exceeded') return 'Storage quota exceeded.'
  return error?.message || 'Upload failed. Please try again.'
}
