const express = require("express");
const router = express.Router();

const Task = require("../models/Task");
const authMiddleware = require("../middleware/authMiddleware");

router.post("/", authMiddleware, async (req, res) => {
    try {
        const { title } = req.body;

        const task = new Task({
            title,
            userId: req.user.id
        });

        await task.save();

        res.json({
            message: "Task Added Successfully",
            task
        });

    } catch (error) {
        console.log(error);

        res.status(500).json({
            message: "Server Error"
        });
    }
});

router.get("/", authMiddleware, async (req, res) => {
    try {
        const tasks = await Task.find({
            userId: req.user.id
        });

        res.json(tasks);

    } catch (error) {
        console.log(error);

        res.status(500).json({
            message: "Server Error"
        });
    }
});
router.delete("/:id", authMiddleware, async (req, res) => {
    try {

        const taskId = req.params.id;

const task = await Task.findOne({
    _id: taskId,
    userId: req.user.id
});

if (!task) {
    return res.status(404).json({
        message: "Task not found or access denied"
    });
}

await Task.findByIdAndDelete(taskId);

res.json({
    message: "Task Deleted Successfully"
});
    } catch (error) {
        console.log(error);

        res.status(500).json({
            message: "Server Error"
        });
    }
});

router.put("/:id", authMiddleware, async (req, res) => {
    try {
        const taskId = req.params.id;
        const { title } = req.body;

        const task = await Task.findOne({
            _id: taskId,
            userId: req.user.id
        });

        if (!task) {
            return res.status(404).json({
                message: "Task not found or access denied"
            });
        }

        task.title = title;

        await task.save();

        res.json({
            message: "Task Updated Successfully",
            task
        });

    } catch (error) {
        console.log(error);

        res.status(500).json({
            message: "Server Error"
        });
    }
});

router.put("/:id/complete", authMiddleware, async (req, res) => {
    try {
        const taskId = req.params.id;

        const task = await Task.findOne({
            _id: taskId,
            userId: req.user.id
        });

        if (!task) {
            return res.status(404).json({
                message: "Task not found or access denied"
            });
        }

        task.completed = !task.completed;

        await task.save();

        res.json({
            message: task.completed
                ? "Task Completed"
                : "Task Marked as Pending",
            task
        });

    } catch (error) {
        console.log(error);

        res.status(500).json({
            message: "Server Error"
        });
    }
});

module.exports = router;