import React, { forwardRef } from "react";
import ReCAPTCHA from "react-google-recaptcha";

const ReCAPTCHAWithRef = forwardRef<ReCAPTCHA, Omit<React.ComponentProps<typeof ReCAPTCHA>, "ref">>(
  (props, ref) => <ReCAPTCHA {...props} ref={ref} />
);
ReCAPTCHAWithRef.displayName = "ReCAPTCHAWithRef";
export default ReCAPTCHAWithRef;
