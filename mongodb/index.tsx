import { initializeModels } from "@/model/initializeModels";
import mongoose from "mongoose";

let connected = false
export const connectToDb = async () => {
    try {

        await initializeModels()
        mongoose.set("strictQuery", true);
        if(connected) {
            console.log("DB already connected!!");
            return;
        }

        const dbUrl = process.env.MONGODB_URL;
        if(!dbUrl) 
            throw new Error("MONGODB_URL is not defined!!");

        await mongoose.connect(dbUrl, {dbName: "Cluster0"});
        connected = true;
        console.log("DB already connected!!");


    } catch(e) {
        console.log("Error: "+ e)
    }
} 