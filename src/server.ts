import app from "./app";
import { connectToMongoDB } from "./config/db";

app.listen(5000, ()=>{
    connectToMongoDB()
});