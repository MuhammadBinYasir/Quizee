import {QuizReport} from "@/components/dashboard/QuizReport";
import {resultRows} from "@/lib/report";
import {rulesOf,type QuestionData} from "@/lib/quiz";
import CreateQuiz from '@/components/forms/createQuiz';
import Dashboardlay from '@/components/reusable/Dashboardlay';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { fetchQuiz } from '@/lib/action/quiz.action';
import { getCurrentUser } from '@/lib/auth';
import React from 'react';
import type { Metadata } from 'next';
import { participantColumns as columns } from "@/components/tables/userTakens/colums";
import { DataTable } from "@/components/tables/userTakens/data-table";
import { redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
    params,
}: {
    params: Promise<{ id: string }>;
}): Promise<Metadata> {
    const { id } = await params;
    try {
        const quiz = await fetchQuiz({ id });
        if (!quiz) {
            return {
                title: 'Edit Quiz',
                description: 'Quiz editor on Quizee.',
            };
        }
        return {
            title: `Edit: ${quiz.title}`,
            description: quiz.desc || 'Edit and manage your quiz questions.',
        };
    } catch {
        return {
            title: 'Edit Quiz',
        };
    }
}

const page = async ({ params }: { params: Promise<{ id: string }> }) => {
    const { id } = await params;
    const user = await getCurrentUser();
    if (!user) redirect('/login');

    const quiz = await fetchQuiz({ id });
    if (!quiz) {
        return (
            <Dashboardlay title="Quiz Not Found" desc="We couldn't find the quiz you requested.">
                <div className="bg-white p-8 rounded-2xl border border-[#e3e3e0] text-center text-sm text-[#7f808a]">
                    No quiz found with ID: {id}
                </div>
            </Dashboardlay>
        );
    }

    if (quiz.userId._id.toString() !== user._id.toString()) {
        return (
            <Dashboardlay title="Unauthorized" desc="You do not have permission to edit this quiz.">
                <div className="bg-white p-8 rounded-2xl border border-red-200 text-center text-sm text-red-600">
                    You can only edit quizzes you created.
                </div>
            </Dashboardlay>
        );
    }

    const userData = {
        userId: String(user._id)
    };

    const data = {
        ...rulesOf(quiz),
        id: String(quiz._id),
        title: quiz.title,
        desc: quiz.desc,
        category: quiz.category,
        visibility: quiz.visibility,
        questions: quiz.questions.map((q: QuestionData) => ({
            question: q.question,
            options: Array.isArray(q.options) ? [...q.options] : [],
            explanation:q.explanation, ans: q.ans
        })),
    };

    const flattenedTakens = (quiz.takens || []).flat();
    const AnalData=resultRows(flattenedTakens);

    return (
        <Dashboardlay
            title={`Edit Quiz: ${quiz.title}`}
            desc="Update questions, options, visibility, and review participant analytics."
        >
            <div className="bg-white border border-[#e3e3e0] rounded-2xl p-4 sm:p-6 shadow-xs">
                <Tabs defaultValue="edit" className="max-w-full w-full">
                    <TabsList className="grid w-[320px] max-w-full h-10 mb-6 mx-auto grid-cols-2 bg-[#f0eef6] rounded-xl p-1">
                        <TabsTrigger value="edit" className="rounded-lg text-xs text-[#615b74] font-semibold data-[state=active]:bg-white data-[state=active]:text-[#8279a9] data-[state=active]:shadow-xs">Edit Questions</TabsTrigger>
                        <TabsTrigger value="anal" className="rounded-lg text-xs text-[#615b74] font-semibold data-[state=active]:bg-white data-[state=active]:text-[#8279a9] data-[state=active]:shadow-xs">Analytics</TabsTrigger>
                    </TabsList>
                    <TabsContent value="edit">
                        <CreateQuiz user={userData} data={data} />
                    </TabsContent>
                    <TabsContent value="anal">
                        <QuizReport id={id} rows={AnalData} revision={quiz.revision??0} questions={data.questions.map((q:QuestionData)=>q.question)}/>
                        <DataTable columns={columns} data={AnalData} />
                    </TabsContent>
                </Tabs>
            </div>
        </Dashboardlay>
    );
};

export default page;