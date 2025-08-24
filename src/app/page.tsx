"use client";
import { Button } from "@/components/ui/button";
import { useTRPC } from "@/trpc/client";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ExternalLink, Loader2, Code, MessageSquare, Clock, CheckCircle2, XCircle } from "lucide-react";
import { Separator } from "@/components/ui/separator";

const Page = () => {
  const trpc = useTRPC();
  const [value, setValue] = useState("");

  // Fetch all messages (results from previous runs)
  const { data: messages, refetch: refetchMessages } = useQuery({
    queryKey: ['messages.getMany'],
    queryFn: async () => {
      return await trpc.messages.getMany.query();
    },
  });

  // Create new sandbox mutation
  const createMessage = useMutation({
    mutationFn: async (data) => {
      return await trpc.messages.create.mutate(data);
    },
    onSuccess: () => {
      setValue(""); // Clear input on success
      setTimeout(() => refetchMessages(), 1000); // Refetch messages after a delay
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!value.trim()) return;
    createMessage.mutate({ content: value });
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleString();
  };

  const getStatusBadge = (message) => {
    if (message.fragment?.sandbox) {
      return <Badge variant="default" className="flex items-center gap-1">
        <CheckCircle2 className="h-3 w-3" />
        Completed
      </Badge>;
    }
    return <Badge variant="secondary" className="flex items-center gap-1">
      <Clock className="h-3 w-3" />
      Processing
    </Badge>;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900">
      <div className="container mx-auto p-6 max-w-6xl">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-3">
            Syntera AI Sandbox
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Create interactive applications instantly. Describe what you want to build and get a live sandbox environment.
          </p>
        </div>

        {/* Create New Sandbox Card */}
        <Card className="mb-8 shadow-lg border-0 bg-white/80 backdrop-blur-sm dark:bg-slate-900/80">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 text-xl">
              <Code className="h-5 w-5 text-blue-500" />
              Create New Sandbox
            </CardTitle>
            <CardDescription className="text-base">
              Describe your application idea and our AI will build it for you with a live preview.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="relative">
                <Input
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  placeholder="e.g., Create a todo app with drag and drop, or Build a calculator with a modern design..."
                  className="h-12 text-base pr-24"
                  disabled={createMessage.isPending}
                />
                <Button
                  type="submit"
                  disabled={createMessage.isPending || !value.trim()}
                  className="absolute right-1 top-1 h-10 px-6"
                >
                  {createMessage.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Building...
                    </>
                  ) : (
                    "Create"
                  )}
                </Button>
              </div>
              {createMessage.isPending && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground bg-blue-50 dark:bg-blue-950/20 p-3 rounded-lg">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  AI is analyzing your request and building your application...
                </div>
              )}
            </form>
          </CardContent>
        </Card>

        {/* Results Section */}
        <div className="space-y-6">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-slate-600" />
            <h2 className="text-2xl font-semibold">Recent Sandboxes</h2>
            {messages && (
              <Badge variant="outline" className="ml-auto">
                {messages.length} total
              </Badge>
            )}
          </div>

          {messages && messages.length > 0 ? (
            <div className="grid gap-6">
              {messages.map((message) => (
                <Card 
                  key={message.id} 
                  className="shadow-md hover:shadow-lg transition-shadow border-0 bg-white/80 backdrop-blur-sm dark:bg-slate-900/80"
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2">
                          {getStatusBadge(message)}
                          <span className="text-sm text-muted-foreground">
                            {formatDate(message.updatedat)}
                          </span>
                        </div>
                        <CardTitle className="text-lg line-clamp-2">
                          {message.content}
                        </CardTitle>
                      </div>
                    </div>
                  </CardHeader>

                  {message.fragment?.sandbox && (
                    <>
                      <Separator />
                      <CardContent className="pt-4">
                        <div className="space-y-4">
                          {/* Sandbox URL */}
                          <div className="flex items-center justify-between p-4 bg-gradient-to-r from-green-50 to-blue-50 dark:from-green-950/20 dark:to-blue-950/20 rounded-lg border border-green-200/50 dark:border-green-800/30">
                            <div>
                              <h3 className="font-semibold text-green-800 dark:text-green-200 mb-1">
                                Live Sandbox
                              </h3>
                              <p className="text-sm text-green-600 dark:text-green-300">
                                Your application is ready and running
                              </p>
                            </div>
                            <a
                              href={message.fragment.sandbox.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors font-medium"
                            >
                              Open App
                              <ExternalLink className="h-4 w-4" />
                            </a>
                          </div>

                          {/* Summary */}
                          {message.fragment.sandbox.summary && (
                            <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
                              <h4 className="font-medium mb-2 text-slate-700 dark:text-slate-300">
                                What was built:
                              </h4>
                              <div className="text-sm text-slate-600 dark:text-slate-400 whitespace-pre-wrap">
                                {message.fragment.sandbox.summary.replace(/<task_summary>|<\/task_summary>/g, "")}
                              </div>
                            </div>
                          )}

                          {/* Files Created */}
                          {message.fragment.sandbox.files && 
                           Object.keys(message.fragment.sandbox.files).length > 0 && (
                            <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
                              <h4 className="font-medium mb-3 text-slate-700 dark:text-slate-300">
                                Files Created ({Object.keys(message.fragment.sandbox.files).length}):
                              </h4>
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                                {Object.keys(message.fragment.sandbox.files).map((filePath) => (
                                  <div
                                    key={filePath}
                                    className="flex items-center gap-2 p-2 bg-white dark:bg-slate-700 rounded border"
                                  >
                                    <Code className="h-3 w-3 text-blue-500 flex-shrink-0" />
                                    <span className="font-mono text-xs text-slate-600 dark:text-slate-300 truncate">
                                      {filePath}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </>
                  )}
                </Card>
              ))}
            </div>
          ) : (
            <Card className="text-center py-12 border-dashed border-2 bg-white/50 dark:bg-slate-900/50">
              <CardContent>
                <Code className="h-12 w-12 text-slate-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-slate-600 dark:text-slate-400 mb-2">
                  No sandboxes created yet
                </h3>
                <p className="text-slate-500 dark:text-slate-500">
                  Create your first sandbox above to get started!
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};

export default Page;