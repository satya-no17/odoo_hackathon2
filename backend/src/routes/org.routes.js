import express from 'express'

import {
    getDepartmentsController,
    createDepartmentController,
    updateDepartmentController,
} from '../controllers/organization.controller.js'

const router = express.Router()

router.get('/', getDepartmentsController)

router.post('/', createDepartmentController)

router.patch('/:id', updateDepartmentController)

export default router