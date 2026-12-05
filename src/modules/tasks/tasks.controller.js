import * as service from "./tasks.service.js";
import { listQuerySchema } from "./tasks.schemas.js";

export const list = async (req, res) => {
  const query = listQuerySchema.parse(req.query);
  res.json(await service.list(req.user, query));
};

export const create = async (req, res) => {
  res.status(201).json(await service.create(req.user, req.body));
};

export const update = async (req, res) => {
  res.json(await service.update(req.user, req.params.id, req.body));
};

export const remove = async (req, res) => {
  await service.remove(req.user, req.params.id);
  res.status(204).end();
};
