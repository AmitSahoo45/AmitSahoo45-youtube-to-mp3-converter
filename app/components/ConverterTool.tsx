'use client'

import { GoogleReCaptchaProvider } from 'react-google-recaptcha-v3'
import FilerHandler, { type FilerHandlerProps } from './FilerHandler'

const ConverterTool = (props: FilerHandlerProps) => (
  <GoogleReCaptchaProvider reCaptchaKey={process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY as string}>
    <FilerHandler {...props} />
  </GoogleReCaptchaProvider>
)

export default ConverterTool
