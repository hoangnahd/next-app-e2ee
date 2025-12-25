"use client"
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { SubmitHandler, useForm } from "react-hook-form";
import toast from "react-hot-toast";
import dynamic from "next/dynamic";
import ReCAPTCHA from "react-google-recaptcha";

interface FormData {
    username: string;
    password: string;
    confirmPassword: string;
}
const LazyReCAPTCHA = dynamic(() => import("./ReCAPTCHAWithRef"), {
    ssr: false,
});

const Form = ( { type="register" } : { type:string } ) => {
    
    const router = useRouter();
    const { register, handleSubmit, formState: { errors }, getValues } = useForm<FormData>();
    const [recaptchaToken, setRecaptchaToken] = useState<string | null>(null);
    const recaptchaRef = useRef<ReCAPTCHA>(null)
    const handleSubmitForm : SubmitHandler<FormData> = async (data) => {
        try {
            
            if (!recaptchaToken) {
                toast.error("Please complete the reCAPTCHA");
                recaptchaRef.current?.reset(); // Reset CAPTCHA
                return;
            }

            if(type == "register") {
                const res = await fetch("/api/auth/register", {
                    headers: {"Content-Type": "application/json"},
                    body: JSON.stringify({...data, recaptchaToken}),
                    method: "POST"
                })
                if (res.ok)
                    router.push("/")
                else
                    toast.error("Something went wrong!");
             }
             if(type == "login") {
                
                const res = await fetch("/api/auth/login", {
                    headers: {"Content-Type": "application/json"},
                    body: JSON.stringify({...data, recaptchaToken}),
                    method: "POST"
                }) 

                if(res?.ok) 
                    router.push("/messages");
                else
                    toast.error("Invalid username or password!");

                return res;
            }   
        } catch(err) {
            // Handle other errors (e.g., invalid credentials, internal server errors)
            console.error("An unexpected error occurred:", err);
            toast.error("Something went wrong! Please try again later.");
        }
    }
    return (
        <div className="container">
            <div className="background hidden md:block">
                <div className="shape"></div>
                <div className="shape"></div>
            </div>
            
            <form 
                onSubmit={handleSubmit(handleSubmitForm)} 
                className={type=="register" ? "min-h-[650px]" : "min-h-[600px]"}
            >
                <div className="flex flex-col gap-4 -mt-3">
                    <h3>
                        {type=="login" ? "Login Here" : "Register Here"}
                    </h3>

                    <label htmlFor="username">Username</label>

                    <input 
                        type="text" 
                        placeholder="Username" 
                        id="username"
                        {...register("username", {
                            required: "Username is required"
                        })}
                    />

                    {errors.username && 
                        (<p className="error">
                            {errors.username.message}
                        </p>)
                    }
                    <label htmlFor="password">Password</label>

                    <input 
                        type="password" 
                        placeholder="Password" 
                        id="password" 
                        {...register("password", {
                            required: "Password is required",
                            validate: (value) => {
                                { if (
                                    type !="login" &&
                                    (value.length < 5 ||
                                    !value.match(/[!@#$%^&*()_+{}\[\]:;<>,.?~\\/-]/))
                                ) {
                                    return "Password must be at least 5 characters and contain at least one special character";
                                }}
                            }
                        })}
                    />
                    {type == "register" && errors.password && (
                        <p className="error">
                            {errors.password.message}
                        </p>
                    )}
                    {/* Confirm Password field */}

                    {type=="register" && (
                        <>
                            <label htmlFor="confirmPassword">Confirm Password</label>
                            <input 
                                type="password" 
                                placeholder="Confirm Password" 
                                id="confirmPassword"
                                {...register("confirmPassword", {
                                    required: "Please confirm your password",
                                    validate: (value) =>
                                    value === getValues("password") ||
                                    "The passwords do not match",
                                })}
                            />
                        </>
                    )}
                    {errors.confirmPassword && (
                        <p className="error">
                            {errors.confirmPassword.message}
                        </p>
                    )}


                    <LazyReCAPTCHA
                        sitekey={process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY || ""}
                        onChange={(token) => setRecaptchaToken(token)}
                        ref={recaptchaRef}
                        className="transform scale-90 origin-top-left"
                    />
                    <button 
                        type="submit" 
                        className="w-full bg-white text-[#080710] py-3 text-lg font-semibold rounded cursor-pointer"
                    >
                        {type=="login" ? "Login" : "Register"}
                    </button>

                    <div className="social">
                        <div className="go"><i className="fab fa-google"></i>  Google</div>
                        <div className="fb"><i className="fab fa-facebook"></i>  Facebook</div>
                    </div>

                    { type === "login" ? (
                        <p className="text-center ">Don&apos;t have an account? 
                        <Link href="/register" className="font-bold">Register</Link> Here</p>
                    ) : (
                        <p className="text-center ">Already have an account?
                        <Link href="/" className="font-bold">Sign In</Link> Here</p>
                    )}
                </div>
                
            </form>
        </div>
    ) 
}
export default Form;