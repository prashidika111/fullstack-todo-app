import prisma from "../lib/prisma.js";
import {StatusCodes} from "http-status-codes";
export const createTodo = async (req, res) => 
{
  try 
  {
    const {title, description, dueDate} = req.body;
    const userId = req.user.userId;
    if (!title || title.trim().length === 0) 
    {
      return res.status(StatusCodes.BAD_REQUEST).json({ error: "Title is required." });
    }
    const todo = await prisma.todo.create({
      data: {
        title: title.trim(),
        description: description?.trim() || null,
        dueDate: dueDate ? new Date(dueDate) : null,
        userId,
      },
    });
    return res.status(StatusCodes.CREATED).json({ message: "Todo created!", todo: formatTodo(todo) });
  } 
  catch (err) 
  {
    console.error(err);
    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: "Server error. Please try again." });
  }
};
export const getTodos = async (req, res) => {
  try {
    const userId = req.user.userId;
    const todos = await prisma.todo.findMany({
      where: 
      {
        userId,
        NOT: {status: "DELETED"},
      },
      orderBy: {createdAt: "desc"},
    });
    return res.status(StatusCodes.OK).json({ todos: todos.map(formatTodo) });
  } 
  catch (err) 
  {
    console.error(err);
    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: "Server error." });
  }
};
export const getTodoById = async (req, res) => 
  {
  try 
  {
    const todoId = parseInt(req.params.id, 10);
    const userId = req.user.userId;
    const todo = await prisma.todo.findUnique({ where: { todoId } });
    if (!todo || todo.status === "DELETED") 
    {
      return res.status(StatusCodes.NOT_FOUND).json({ error: "Todo not found." });
    }
    if (todo.userId !== userId) 
    {
      return res.status(StatusCodes.FORBIDDEN).json({ error: "Access denied." });
    }
    return res.status(StatusCodes.OK).json({ todo: formatTodo(todo) });
  } 
  catch (err) 
  {
    console.error(err);
    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: "Server error." });
  }
};
export const updateTodo = async (req, res) => {
  try 
  {
    const todoId = parseInt(req.params.id, 10);
    const userId = req.user.userId;
    const { title, description, dueDate } = req.body;
    if (!title || title.trim().length === 0) 
    {
      return res.status(StatusCodes.BAD_REQUEST).json({ error: "Title is required." });
    }
    const existing = await prisma.todo.findUnique({ where: { todoId } });
    if (!existing || existing.status === "DELETED") 
    {
      return res.status(StatusCodes.NOT_FOUND).json({ error: "Todo not found." });
    }
    if (existing.userId !== userId) 
    {
      return res.status(StatusCodes.FORBIDDEN).json({ error: "Access denied." });
    }
    const updated = await prisma.todo.update({
      where: {todoId},
      data: 
      {
        title: title.trim(),
        description: description?.trim() || null,
        dueDate: dueDate ? new Date(dueDate) : null,
      },
    });
    return res.status(StatusCodes.OK).json({ message: "Todo updated!", todo: formatTodo(updated) });
  } 
  catch (err) 
  {
    console.error(err);
    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: "Server error." });
  }
};
export const completeTodo = async (req, res) => {
  try 
  {
    const todoId = parseInt(req.params.id, 10);
    const userId = req.user.userId;
    const existing = await prisma.todo.findUnique({ where: { todoId } });
    if (!existing || existing.status === "DELETED") 
    {
      return res.status(StatusCodes.NOT_FOUND).json({ error: "Todo not found." });
    }
    if (existing.userId !== userId) 
    {
      return res.status(StatusCodes.FORBIDDEN).json({ error: "Access denied." });
    }
    const updated = await prisma.todo.update(
    {
      where: { todoId },
      data: { status: "COMPLETED" },
    });
    return res.status(StatusCodes.OK).json({ message: "Todo marked as completed!", todo: formatTodo(updated) });
  } 
  catch (err) 
  {
    console.error(err);
    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: "Server error." });
  }
};
export const updateStatusTodo = async (req, res) => {
  try {
    const todoId = parseInt(req.params.id, 10);
    const userId = req.user.userId;
    const {status} = req.body;
    const validStatuses = ["NOT_STARTED", "ONGOING", "COMPLETED"];
    if (!status || !validStatuses.includes(status)) 
    {
      return res.status(StatusCodes.BAD_REQUEST).json({ error: "Invalid status. Must be NOT_STARTED, ONGOING, or COMPLETED." });
    }
    const existing = await prisma.todo.findUnique({ where: { todoId } });
    if (!existing || existing.status === "DELETED") 
    {
      return res.status(StatusCodes.NOT_FOUND).json({ error: "Todo not found." });
    }
    if (existing.userId !== userId) 
    {
      return res.status(StatusCodes.FORBIDDEN).json({ error: "Access denied." });
    }
    const updated = await prisma.todo.update(
    {
      where: { todoId },
      data: { status },
    });
    return res.status(StatusCodes.OK).json({ message: "Todo status updated!", todo: formatTodo(updated) });
  } 
  catch (err) 
  {
    console.error(err);
    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: "Server error." });
  }
};
export const deleteTodo = async (req, res) => 
{
  try 
  {
    const todoId = parseInt(req.params.id, 10);
    const userId = req.user.userId;
    const existing = await prisma.todo.findUnique({ where: { todoId } });
    if (!existing || existing.status === "DELETED") 
    {
      return res.status(StatusCodes.NOT_FOUND).json({ error: "Todo not found." });
    }
    if (existing.userId !== userId) 
    {
      return res.status(StatusCodes.FORBIDDEN).json({ error: "Access denied." });
    }
    await prisma.todo.update(
    {
      where: { todoId },
      data: { status: "DELETED" },
    });
    return res.status(StatusCodes.OK).json({ message: "Todo deleted successfully." });
  } 
  catch (err) 
  {
    console.error(err);
    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: "Server error." });
  }
};
function formatTodo(todo) 
{
  const statusLabels = {NOT_STARTED: "Not Started Yet",ONGOING: "Ongoing",COMPLETED: "Completed",DELETED: "Deleted",}
  return {
    id: todo.todoId,
    title: todo.title,
    description: todo.description || "",
    status: todo.status,
    statusLabel: statusLabels[todo.status] || todo.status,
    dueDate: todo.dueDate ? todo.dueDate.toISOString().split("T")[0] : null,
    createdAt: todo.createdAt,
    updatedAt: todo.updatedAt,
  };
}
