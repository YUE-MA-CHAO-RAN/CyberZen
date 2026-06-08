export const isAndroidPlus = () => {
  try { return !!(typeof plus !== 'undefined' && plus.os && plus.os.name === 'Android' && plus.android) } catch (_) {}
  return false
}

const VERSION = 'v4'

const androidSdk = () => {
  try {
    if (!isAndroidPlus()) return 0
    const BuildVersion = plus.android.importClass('android.os.Build$VERSION')
    const sdk = Number(BuildVersion.SDK_INT || 0)
    return sdk
  } catch (_) {
    return 0
  }
}

export const ensureAndroidReadPermission = () => new Promise((resolve, reject) => {
  try {
    if (!isAndroidPlus()) { resolve(false); return }
    const sdk = androidSdk()
    const perms = []
    if (!sdk || sdk <= 32) perms.push('android.permission.READ_EXTERNAL_STORAGE')
    if (sdk >= 33) {
      perms.push('android.permission.READ_MEDIA_IMAGES')
      perms.push('android.permission.READ_MEDIA_VIDEO')
      perms.push('android.permission.READ_MEDIA_AUDIO')
    }
    if (!perms.length) { resolve(true); return }
    if (typeof plus.android.requestPermissions !== 'function') { resolve(true); return }
    plus.android.requestPermissions(perms, (res) => {
      try {
        if (res && Array.isArray(res.deniedAlways) && res.deniedAlways.length) { reject(new Error('perm_denied')); return }
        if (res && Array.isArray(res.deniedPresent) && res.deniedPresent.length) { reject(new Error('perm_denied')); return }
      } catch (_) {}
      resolve(true)
    }, () => reject(new Error('perm_denied')))
  } catch (_) {
    resolve(true)
  }
})

export const pickAndroidTextUri = () => new Promise((resolve, reject) => {
  try {
    if (!isAndroidPlus()) { reject(new Error('android_unavailable')); return }
    const main = plus.android.runtimeMainActivity()
    const Intent = plus.android.importClass('android.content.Intent')
    const DocumentsContract = plus.android.importClass('android.provider.DocumentsContract')
    const intent = new Intent(Intent.ACTION_OPEN_DOCUMENT)
    intent.addCategory(Intent.CATEGORY_OPENABLE)
    intent.setType('*/*')
    try {
      const mimeTypes = ['text/plain', 'text/*']
      plus.android.invoke(intent, 'putExtra', Intent.EXTRA_MIME_TYPES, mimeTypes)
    } catch (_) {}
    try {
      const downloadsRoot = plus.android.invoke(DocumentsContract, 'buildRootUri', 'com.android.providers.downloads.documents', 'downloads')
      if (downloadsRoot) plus.android.invoke(intent, 'putExtra', DocumentsContract.EXTRA_INITIAL_URI, downloadsRoot)
    } catch (_) {}
    try { plus.android.invoke(intent, 'putExtra', Intent.EXTRA_LOCAL_ONLY, true) } catch (_) {}
    let startIntent = intent
    try {
      const chooser = plus.android.invoke(Intent, 'createChooser', intent, '选择TXT')
      if (chooser) startIntent = chooser
    } catch (_) {}
    const REQUEST_CODE = 49101
    const prev = main.onActivityResult
    main.onActivityResult = (requestCode, resultCode, data) => {
      try { if (typeof prev === 'function') prev(requestCode, resultCode, data) } catch (_) {}
      if (Number(requestCode) !== REQUEST_CODE) return
      main.onActivityResult = prev
      if (Number(resultCode) !== -1 || !data) { reject(new Error('chooseFile failed')); return }
      let uriObj = null
      try { uriObj = data.getData() } catch (_) {}
      if (!uriObj) { reject(new Error('no path')); return }
      try {
        const resolver = main.getContentResolver()
        try { plus.android.importClass(resolver) } catch (_) {}
        try {
          const flags = Number(plus.android.invoke(data, 'getFlags') || 0)
          const mask = Number(Intent.FLAG_GRANT_READ_URI_PERMISSION) | Number(Intent.FLAG_GRANT_WRITE_URI_PERMISSION)
          const takeFlags = flags & mask
          if (takeFlags) plus.android.invoke(resolver, 'takePersistableUriPermission', uriObj, takeFlags)
        } catch (_) {}
      } catch (_) {}
      resolve(String(uriObj.toString()))
    }
    try {
      intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
      intent.addFlags(Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION)
      intent.addFlags(Intent.FLAG_GRANT_PREFIX_URI_PERMISSION)
    } catch (_) {}
    try {
      if (startIntent && startIntent !== intent) {
        startIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        startIntent.addFlags(Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION)
        startIntent.addFlags(Intent.FLAG_GRANT_PREFIX_URI_PERMISSION)
      }
    } catch (_) {}
    main.startActivityForResult(startIntent, REQUEST_CODE)
  } catch (e) {
    reject(e)
  }
})

const getAndroidUriMeta = (uriStr) => new Promise((resolve) => {
  try {
    if (!isAndroidPlus()) { resolve({ name: '', size: 0 }); return }
    const main = plus.android.runtimeMainActivity()
    const Uri = plus.android.importClass('android.net.Uri')
    const OpenableColumns = plus.android.importClass('android.provider.OpenableColumns')
    const uriObj = plus.android.invoke(Uri, 'parse', String(uriStr || ''))
    const resolver = main.getContentResolver()
    try { plus.android.importClass(resolver) } catch (_) {}
    const cursor = plus.android.invoke(resolver, 'query', uriObj, null, null, null, null)
    if (!cursor) { resolve({ name: '', size: 0 }); return }
    plus.android.importClass(cursor)
    let name = ''
    let size = 0
    try {
      const nameIndex = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
      const sizeIndex = cursor.getColumnIndex(OpenableColumns.SIZE)
      if (cursor.moveToFirst()) {
        if (nameIndex >= 0) name = String(cursor.getString(nameIndex) || '')
        if (sizeIndex >= 0) size = Number(cursor.getLong(sizeIndex) || 0)
      }
    } catch (_) {}
    try { cursor.close() } catch (_) {}
    resolve({ name, size })
  } catch (_) {
    resolve({ name: '', size: 0 })
  }
})

export const readAndroidTextFromUri = (uriStr, encoding = 'UTF-8') => new Promise(async (resolve, reject) => {
  try {
    if (!isAndroidPlus()) { reject(new Error('android_unavailable')); return }
    const main = plus.android.runtimeMainActivity()
    const Uri = plus.android.importClass('android.net.Uri')
    const uriObj = plus.android.invoke(Uri, 'parse', String(uriStr || ''))
    try { plus.android.importClass(uriObj) } catch (_) {}
    const resolver = main.getContentResolver()
    try { plus.android.importClass(resolver) } catch (_) {}
    const authority = (() => {
      try {
        const a = String(plus.android.invoke(uriObj, 'getAuthority') || '')
        if (a) return a
      } catch (_) {}
      try {
        const m = String(uriStr || '').match(/^content:\/\/([^/]+)\//i)
        return m ? String(m[1] || '') : ''
      } catch (_) {}
      return ''
    })()

    const docIdFromUriStr = () => {
      try {
        const m = String(uriStr || '').match(/\/document\/([^/?#]+)/i)
        if (!m) return ''
        return decodeURIComponent(String(m[1] || ''))
      } catch (_) {
        return ''
      }
    }

    const tryOpenViaMediaStore = () => {
      try {
        const DocumentsContract = plus.android.importClass('android.provider.DocumentsContract')
        const ContentUris = plus.android.importClass('android.content.ContentUris')
        const MediaStore = plus.android.importClass('android.provider.MediaStore')
        let docId = ''
        try {
          if (typeof DocumentsContract.getDocumentId === 'function') docId = String(DocumentsContract.getDocumentId(uriObj) || '')
          else docId = String(plus.android.invoke(DocumentsContract, 'getDocumentId', uriObj) || '')
        } catch (_) {}
        if (!docId) docId = docIdFromUriStr()
        const parts = docId.split(':')
        const type = String(parts[0] || '')
        const idStr = String(parts[1] || '')
        const id = Number(idStr)
        if (!id || !isFinite(id)) return { is: null, docId }
        let base = null
        try {
          if (type === 'image') base = plus.android.invoke(MediaStore.Images.Media, 'EXTERNAL_CONTENT_URI')
          else if (type === 'video') base = plus.android.invoke(MediaStore.Video.Media, 'EXTERNAL_CONTENT_URI')
          else if (type === 'audio') base = plus.android.invoke(MediaStore.Audio.Media, 'EXTERNAL_CONTENT_URI')
          else base = plus.android.invoke(MediaStore.Files, 'getContentUri', 'external')
        } catch (_) {
          base = plus.android.invoke(MediaStore.Files, 'getContentUri', 'external')
        }
        if (!base) return { is: null, docId }
        const mediaUri = plus.android.invoke(ContentUris, 'withAppendedId', base, Number(id))
        if (!mediaUri) return { is: null, docId }
        try { plus.android.importClass(mediaUri) } catch (_) {}
        const openStreamFor = (u) => {
          let is = null
          try {
            if (typeof resolver.openInputStream === 'function') is = resolver.openInputStream(u)
            else is = plus.android.invoke(resolver, 'openInputStream', u)
          } catch (_) {}
          if (is) return is
          try {
            let pfd = null
            if (typeof resolver.openFileDescriptor === 'function') pfd = resolver.openFileDescriptor(u, 'r')
            else pfd = plus.android.invoke(resolver, 'openFileDescriptor', u, 'r')
            if (pfd) {
              plus.android.importClass(pfd)
              const FileInputStream = plus.android.importClass('java.io.FileInputStream')
              return new FileInputStream(pfd.getFileDescriptor())
            }
          } catch (_) {}
          return null
        }
        const is = openStreamFor(mediaUri)
        return { is: is || null, docId }
      } catch (_) {
        return { is: null, docId: '' }
      }
    }

    const openStreamOnce = () => {
      let is = null
      let openErr = null
      const tried = { openInputStream: false, openFileDescriptor: false, openAssetFileDescriptor: false }
      try {
        tried.openInputStream = true
        if (typeof resolver.openInputStream === 'function') is = resolver.openInputStream(uriObj)
        else is = plus.android.invoke(resolver, 'openInputStream', uriObj)
        if (!is) openErr = new Error('openInputStream returned null')
      } catch (e) {
        openErr = e
      }
      let pfd = null
      let fis = null
      let afd = null
      if (!is) {
        try {
          tried.openFileDescriptor = true
          if (typeof resolver.openFileDescriptor === 'function') pfd = resolver.openFileDescriptor(uriObj, 'r')
          else pfd = plus.android.invoke(resolver, 'openFileDescriptor', uriObj, 'r')
          if (pfd) {
            plus.android.importClass(pfd)
            const FileInputStream = plus.android.importClass('java.io.FileInputStream')
            fis = new FileInputStream(pfd.getFileDescriptor())
            is = fis
          }
        } catch (_) {}
      }
      if (!is) {
        try {
          tried.openAssetFileDescriptor = true
          if (typeof resolver.openAssetFileDescriptor === 'function') afd = resolver.openAssetFileDescriptor(uriObj, 'r')
          else afd = plus.android.invoke(resolver, 'openAssetFileDescriptor', uriObj, 'r')
          if (afd) {
            plus.android.importClass(afd)
            if (typeof afd.createInputStream === 'function') is = afd.createInputStream()
            else is = plus.android.invoke(afd, 'createInputStream')
          }
        } catch (_) {}
      }
      return { is, openErr, tried, pfd, fis, afd }
    }

    let { is, openErr, tried, pfd, fis, afd } = openStreamOnce()
    let docId = ''
    if (!is) {
      try { await ensureAndroidReadPermission() } catch (e) { reject(e); return }
      ;({ is, openErr, tried, pfd, fis, afd } = openStreamOnce())
    }
    if (!is && authority === 'com.android.providers.media.documents') {
      const r = tryOpenViaMediaStore()
      is = r.is
      docId = r.docId || ''
    }
    if (!is) {
      let extra = ''
      try {
        const m = (openErr && (openErr.message || openErr.toString)) ? String(openErr.message || openErr.toString()) : ''
        const bits = [
          m ? `reason=${m}` : '',
          `try(openInputStream)=${tried.openInputStream}`,
          `try(openFileDescriptor)=${tried.openFileDescriptor}`,
          `try(openAssetFileDescriptor)=${tried.openAssetFileDescriptor}`,
          authority ? `auth=${authority}` : '',
          docId ? `docId=${docId}` : '',
          uriStr ? `uri=${String(uriStr).slice(0, 120)}` : ''
        ].filter(Boolean)
        if (bits.length) extra = `: ${bits.join(', ')}`
      } catch (_) {}
      reject(new Error(`no file[${VERSION}]${extra}`))
      return
    }
    try { plus.android.importClass(is) } catch (_) {}
    const InputStreamReader = plus.android.importClass('java.io.InputStreamReader')
    const BufferedReader = plus.android.importClass('java.io.BufferedReader')
    const StringBuilder = plus.android.importClass('java.lang.StringBuilder')
    const br = new BufferedReader(new InputStreamReader(is, String(encoding || 'UTF-8')))
    const sb = new StringBuilder()
    let line = null
    while ((line = br.readLine()) !== null) {
      sb.append(line)
      sb.append('\n')
    }
    try { br.close() } catch (_) {}
    try { is.close() } catch (_) {}
    try { if (fis) fis.close() } catch (_) {}
    try { if (pfd) pfd.close() } catch (_) {}
    try { if (afd) afd.close() } catch (_) {}
    const meta = await getAndroidUriMeta(uriStr)
    resolve({ text: String(sb.toString() || ''), name: meta.name || '', size: Number(meta.size || 0) })
  } catch (e) {
    reject(e)
  }
})
