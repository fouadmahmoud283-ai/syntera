import { baseProcedure, createTRPCRouter } from "@/trpc/init";
import z from "zod";
import prisma  from "@/lib/db";
import { inngest } from "@/inngest/client"; // Importing missing inngest

export const messagesRouter = createTRPCRouter({
    getMany: baseProcedure
        .query(async () => {
            return await prisma.message.findMany({
                orderBy: {
                    updatedat: "desc"
                }
            });
        }),
    create: baseProcedure
        .input(z.object({
            content: z.string().min(1, { message: "Message is required" }).max(1000, { message: "Message is too long" }),
        }))
        .mutation(async ({ input }) => {
            const newMessage = await prisma.message.create({
                data: {
                    content: input.content, // Fixing the data property
                    role: "user",
                    type: "Result",
                },
            });

            const jobId = `job_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

            await inngest.send({
                name: 'code-agent/run',
                data: {
                    value: input.content, // Fixing the value property
                    jobId: jobId,
                },
            });

            return newMessage; // Adding a return statement
        }),
});