import {
    getDepartmentSetup,
    createDepartment,
    updateDepartment,
} from '../services/organization.service.js'

export const getDepartmentsController = async (
    req,
    res
) => {
    try {
        const data = await getDepartmentSetup()

        return res.status(200).json(data)
    } catch (error) {
        console.error(error)

        return res.status(500).json({
            message: 'Failed to load departments',
        })
    }
}

export const createDepartmentController = async (
    req,
    res
) => {
    try {
        const department = await createDepartment(req.body)

        return res.status(201).json(department)
    } catch (error) {
        console.error(error)

        return res
            .status(error.statusCode || 500)
            .json({
                message:
                    error.message || 'Failed to create department',
            })
    }
}

export const updateDepartmentController = async (
    req,
    res
) => {
    try {
        const department = await updateDepartment(
            req.params.id,
            req.body
        )

        return res.status(200).json(department)
    } catch (error) {
        console.error(error)

        return res
            .status(error.statusCode || 500)
            .json({
                message:
                    error.message || 'Failed to update department',
            })
    }
}