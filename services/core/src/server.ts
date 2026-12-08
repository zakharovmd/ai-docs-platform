import express, {type NextFunction, type Request, type Response} from 'express';
import {documentsRouter} from "./documents/documents.router.ts";

const app = express();

app.use(express.json());
app.use('/documents', documentsRouter);

const PORT = process.env.PORT || 3000;

app.get('/health', (req, res) => {
    res.status(200).send({message: 'ok'})
})

app.use((req, res) => {
    res.status(404).json({error: 'Not found'});
});

app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    console.log(err)
    res.status(500).send({message: 'Something went wrong'})
})

app.listen(PORT, () => {
    console.log(`Listening on port ${PORT}`);
})