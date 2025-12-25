
import mongoose from "mongoose";


const UserSchema = new mongoose.Schema({
    username : {
        require: true,
        type: String,
    },
    password : {
        require: true,
        type: String, 
    },
    profileImage : {
        require: true,
        type: String
    },
    lastActivate : {
        default: Date.now,
        type: Date
    },
    chats : {
        type: [{ref: "Chat", type: mongoose.Schema.Types.ObjectId}],
        default: []
    },
    publicKey: {
        type: String,
        require: ""
    },
    encryptedPrivateKey: {
        type: String,
        default:""
    }
})

const User = mongoose.models.User || mongoose.model("User", UserSchema);

export default User;
