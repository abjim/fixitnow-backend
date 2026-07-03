import { Prisma } from '@prisma/client';
import AppError from '../../errors/AppError';
import prisma from '../../shared/prisma';
import calculatePagination from '../../utils/calculatePagination';

// "AC Repair" => "ac-repair"
const makeSlug = (name: string) =>
  name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const createCategory = async (payload: {
  name: string;
  description?: string;
  icon?: string;
}) => {
  const isExist = await prisma.category.findUnique({
    where: { name: payload.name },
  });

  if (isExist) {
    throw new AppError(409, 'Category already exists');
  }

  const result = await prisma.category.create({
    data: { ...payload, slug: makeSlug(payload.name) },
  });

  return result;
};

const getAllCategories = async (
  filters: Record<string, unknown>,
  options: Record<string, unknown>,
) => {
  const { page, limit, skip, sortBy, sortOrder } = calculatePagination(options);

  const search = filters.search as string | undefined;
  const isActive = filters.isActive as string | undefined;

  const where: Prisma.CategoryWhereInput = {};

  if (search) {
    where.name = { contains: search, mode: 'insensitive' };
  }

  if (isActive) {
    where.isActive = isActive === 'true';
  }

  const [data, total] = await Promise.all([
    prisma.category.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
      include: {
        _count: { select: { services: true } },
      },
    }),
    prisma.category.count({ where }),
  ]);

  return {
    meta: { page, limit, total, totalPage: Math.ceil(total / limit) },
    data,
  };
};

const getSingleCategory = async (id: string) => {
  const category = await prisma.category.findUnique({
    where: { id },
    include: { _count: { select: { services: true } } },
  });

  if (!category) {
    throw new AppError(404, 'Category not found');
  }

  return category;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const updateCategory = async (id: string, payload: any) => {
  const category = await prisma.category.findUnique({ where: { id } });

  if (!category) {
    throw new AppError(404, 'Category not found');
  }

  // update the slug also when name is changed
  if (payload.name && payload.name !== category.name) {
    payload.slug = makeSlug(payload.name);
  }

  const result = await prisma.category.update({ where: { id }, data: payload });

  return result;
};

const deleteCategory = async (id: string) => {
  const category = await prisma.category.findUnique({
    where: { id },
    include: { _count: { select: { services: true } } },
  });

  if (!category) {
    throw new AppError(404, 'Category not found');
  }

  if (category._count.services > 0) {
    throw new AppError(400, 'This category has services, can not delete it');
  }

  await prisma.category.delete({ where: { id } });

  return null;
};

export const CategoryServices = {
  createCategory,
  getAllCategories,
  getSingleCategory,
  updateCategory,
  deleteCategory,
};
