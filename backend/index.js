const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const multer = require('multer');
const jwt = require('jsonwebtoken');
const { Server } = require('socket.io');
const http = require('http');

const app = express();
app.use(cors());
app.use(bodyParser.json());

const upload = multer({ dest: 'uploads/' });
const SECRET = "artifi_secret";

let users = [];
let products = [
  {id: 1, name: "Tanjore Painting", category: "normal", price: 5000, image: "/images/tanjore.svg", rating: 4.5},
  {id: 2, name: "Kanchipuram Saree", category: "normal", price: 8000, image: "/images/saree.svg", rating: 4.2},
  {id: 3, name: "Bronze Idol", category: "auction", price: 15000, image: "/images/bronze.svg", rating: 5.0}
];

app.post('/auth/signup', (req,res) => {
  const {name,email,role} = req.body;
  const token = jwt.sign({email,role}, SECRET);
  users.push({name,email,role});
  res.json({token});
});

app.post('/auth/login', (req,res) => {
  const {email} = req.body;
  const user = users.find(u=>u.email===email);
  if(user){
    const token = jwt.sign({email:user.email, role:user.role}, SECRET);
    res.json({token});
  } else {
    res.status(401).json({error:"Invalid"});
  }
});

app.get('/products', (req,res) => res.json(products));

app.post('/custom-request', (req,res) => {
  res.json({message:"Custom request received", data:req.body});
});

app.post('/verify', upload.single('file'), (req,res) => {
  res.json({authenticity:"Likely Authentic", extracted:{name:"Artisan Cert", date:"2023"}});
});

app.get('/ai/recommend/:id', (req,res)=>{
  const id = req.params.id;
  res.json({recommendation:`Based on product ${id}, we suggest you also check artisan items.`});
});

app.post('/rate/:id', (req,res)=>{
  const {rating} = req.body;
  const product = products.find(p=>p.id==req.params.id);
  if(product){
    product.rating = (product.rating + rating)/2;
    res.json({success:true, rating:product.rating});
  } else res.status(404).json({error:"Not found"});
});

const server = http.createServer(app);
const io = new Server(server, {cors:{origin:"*"}});

let currentBid = {amount:15000, bidder:"Initial"};
io.on('connection', (socket)=>{
  socket.on('join-auction',(data)=>{
    socket.emit('new-bid', currentBid);
  });
  socket.on('place-bid',(bid)=>{
    if(bid.amount>currentBid.amount){
      currentBid=bid;
      io.emit('new-bid', currentBid);
    }
  });
});

server.listen(4000, ()=>console.log("Backend running on port 4000"));
