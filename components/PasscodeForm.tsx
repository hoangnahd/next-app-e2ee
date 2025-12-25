import { fetchDHConfig } from '@/lib/action';
import { UserKeys } from '@/lib/definitions';
import { handlePassCodeSubmit } from '@/lib/utils';
import { useRef, useState, useEffect, RefObject, ChangeEvent, FocusEvent, KeyboardEvent, ClipboardEvent } from 'react';

export default function PasscodeForm({accountId}:{accountId: string}) {
  const [code, setCode] = useState('');
  const [secret, setSecret] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [DH, setDH] = useState<UserKeys>();

  const inputRefs: RefObject<HTMLInputElement | null>[] = [
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
  ];
  
  const secretInputRef: RefObject<HTMLInputElement | null> = useRef<HTMLInputElement>(null);

  const resetCode = () => {
    inputRefs.forEach(ref => {
      if (ref.current) ref.current.value = '';
    });
    setCode('');
    setSecret('');
    if (secretInputRef.current) secretInputRef.current.value = '';
    if (inputRefs[0].current) inputRefs[0].current.focus();
  };

  // Fetch the DH config (dh_p) if no private key is stored.
  useEffect(() => {
    async function fetchAndSetDH() {
      const dh = await fetchDHConfig();
      if (!dh) {
        throw new Error("Integrity check failed or DH not provided");
      }
      localStorage.setItem("dh_p", dh?.p);
      setDH(dh);
    }
    fetchAndSetDH();

  }, []);

  useEffect(() => {
    resetCode();
  }, []);
  
  useEffect(() => {
    if(!DH?.p) {
      console.error("p is missing");
      return;
    }

    if (code.length === 6 && secret.length >= 6) {
      console.log("Starting verification...");
      setIsVerifying(true);

      // Defer the verification function to ensure the spinner shows up.
      setTimeout(() => {
        Promise.resolve(
          handlePassCodeSubmit(code, accountId, secret, DH.p, DH?.encryptedKey, DH?.publicKey)
        )
          .then((result) => {
            console.log("Verification result:", result);
          })
          .catch((error) => {
            console.error("Verification error:", error);
          })
          .finally(() => {
            // Optional: add a delay to keep the spinner visible
            window.location.reload();
          });
      }, 100);
    } else if (code.length === 6 && secret.length < 6 && secretInputRef.current) {
        secretInputRef.current.focus();
    }
  }, [code, secret, accountId, isVerifying]);
  
  // Handle input for passcode digits.
  function handleInput(e: ChangeEvent<HTMLInputElement>, index: number): void {
    const input = e.target;
    const previousInput = inputRefs[index - 1];
    const nextInput = inputRefs[index + 1];

    const newValue = input.value;

    // If an unexpected character or more than one character is entered, reset the form.
    if (newValue.length > 1 || (newValue && !/^[a-zA-Z0-9]$/.test(newValue))) {
      resetCode();
      return;
    }

    // Update the overall passcode state.
    const newCode = code.split('');
    newCode[index] = newValue;
    setCode(newCode.join(''));

    input.select();

    if (newValue === '' && previousInput && previousInput.current) {
      previousInput.current.focus();
    } else if (newValue && nextInput && nextInput.current) {
      nextInput.current.select();
    }
  }

  // When an input gains focus, select its content.
  function handleFocus(e: FocusEvent<HTMLInputElement>): void {
    e.target.select();
  }

  // Handle backspace (or delete) for passcode inputs.
  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>, index: number): void {
    if (e.key === 'Backspace') {
      const input = e.target as HTMLInputElement;
      // If current input is already empty, clear previous input.
      if (!input.value && index > 0) {
        const previousInput = inputRefs[index - 1];
        if (previousInput && previousInput.current) {
          // Clear previous input's value.
          previousInput.current.value = '';
          // Update the overall passcode state.
          const newCode = code.split('');
          newCode[index - 1] = '';
          setCode(newCode.join(''));
          // Focus the previous input.
          previousInput.current.focus();
        }
        // Prevent default backspace behavior.
        e.preventDefault();
      }
    }
  }
  

  // Handle pasted characters for the passcode.
  const handlePaste = (e: ClipboardEvent<HTMLInputElement>): void => {
    const pastedCode = e.clipboardData.getData('text');
    // Accept the paste only if it's exactly 6 alphanumeric characters.
    if (pastedCode.length === 6 && /^[a-zA-Z0-9]{6}$/.test(pastedCode)) {
      setCode(pastedCode);
      inputRefs.forEach((inputRef, index) => {
        if (inputRef.current) {
          inputRef.current.value = pastedCode.charAt(index);
        }
      });
    } else {
      resetCode();
    }
  };
  
  // Conditionally render the spinner if verification is in progress.
  if (isVerifying) {
    return (
      <div className='relative h-screen min-w-[275px] w-1/4 border-r-2'>
        <div className="spinner-wrapper">
          <div className="spinner"></div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-5 items-center justify-center border-r-2 px-10 h-screen min-w-[275px] w-1/4">
      <h3 className="text-2xl tracking-tighter pl-3 w-full">Enter passcode</h3>
      <div className="flex gap-2 relative">
        {inputRefs.map((ref, index) => (
          <input
            key={index}
            type="text"
            maxLength={1}
            autoComplete="off"
            disabled={isVerifying}
            className={`w-5 h-5 rounded-full border flex items-center justify-center ${
              code[index] && "bg-white"
            }`}
            
            onChange={(e) => handleInput(e, index)}
            ref={ref}
            autoFocus={index === 0}
            onFocus={handleFocus}
            onKeyDown={(e) => handleKeyDown(e, index)}
            onPaste={handlePaste}
          />
        ))}
      </div>
      <h3 className="text-2xl tracking-tighter pl-3 w-full">Enter secret</h3>
      <div>
        <input
          type="password"
          autoComplete="new-password"
          disabled={isVerifying}
          value={secret}
          onChange={(e) => setSecret(e.target.value)}
          ref={secretInputRef}
          className="text-2xl p-2 text-center border"
        />
      </div>
    </div>
  );
}
