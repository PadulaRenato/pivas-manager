import React from 'react'
import { ComprasPage as _ComprasPage } from './ComprasPage'

// Re-export the existing component under the new semantic name
export const InsumosPage: React.FC = () => {
  return <_ComprasPage />
}

export default InsumosPage
