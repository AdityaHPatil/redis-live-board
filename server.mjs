import express from "express";
import {createClient} from "redis";

const app=express();

app.use(express.json());


const publisher=createClient({
	url:"redis://localhost:6380"
});

const subscriber=createClient({
	url:"redis://localhost:6380"
});

publisher.on("error",err=>console.log("Publisher error: ",err));

subscriber.on("error",err=>console.log("Subscriber error: ",err));

await publisher.connect();
await subscriber.connect();

console.log("Connected to Redis");

const clients=new Set();



await subscriber.subscribe("announcements",(message)=>{
        console.log("Received from Redis:",message);

        for (const client of clients){
                client.write(`data: ${message}\n\n`);
        }
});

app.get("/events",(req,res)=>{
        res.setHeader("Content-Type","text/event-stream");
        res.setHeader("Cache-Control","no-cache");
        res.setHeader("Connection","keep-alive");

        res.flushHeaders();

        clients.add(res);

        req.on("close",()=>{
                clients.delete(res);
        });
});

app.post("/publish", async (req, res) => {
    await publisher.publish("announcements", req.body.message);
    res.json({ success: true });
});

app.use("/",(req,res)=>{
        res.sendFile("index.html",{
                root:"public"
        });
});

app.listen(3000, () => {
    console.log("Server running at http://localhost:3000");
});
