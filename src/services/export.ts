import api from './api'

export const exportApi = {
  exportInbound: (recordIds: number[]) => {
    console.log('发送入库导出请求，记录ID:', recordIds)
    return api.post('/export/inbound', { recordIds }, { responseType: 'blob' })
  },
  exportOutbound: (recordIds: number[]) => {
    console.log('发送出库导出请求，记录ID:', recordIds)
    return api.post('/export/outbound', { recordIds }, { responseType: 'blob' })
  },
}

export const downloadFile = (blob: Blob, filename: string) => {
  const url = window.URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  window.URL.revokeObjectURL(url)
}
