using System.Text.Json.Serialization;
using Tily.Core.Git;

namespace Tily.Host.Bridge;

public sealed record GitStateMessage(string Path, SerializedJson State, string DisplayRoot) : IBridgeMessage
{
    public string Type => "git.state";
}

public sealed record GitStateFailedMessage(string Path, string? Error) : IBridgeMessage
{
    public string Type => "git.state";
}

public sealed record GitChangedMessage(string Path) : IBridgeMessage
{
    public string Type => "git.changed";
}

public sealed record GitHistoryMessage(GitHistoryModel History, string? Error) : IBridgeMessage
{
    public string Type => "git.history";
}

public sealed record GitReadMessage<T>(string Type, int Request, T Result) : IBridgeMessage;

public sealed record GitDoneMessage(string Operation, string Message, bool Warning, string? Output) : IBridgeMessage
{
    public string Type => "git.done";
}

public sealed record GitPushRejectedMessage(string Operation, string Branch, string Message, string Output) : IBridgeMessage
{
    public string Type => "git.pushRejected";
}

public sealed record GitFailedMessage(string Operation, string Message, string? Output, GitFailureCode? Code) : IBridgeMessage
{
    public string Type => "git.failed";
}

public sealed record GitAutoFetchStartedMessage(string Path) : IBridgeMessage
{
    public string Type => "git.autoFetchStarted";
}

public sealed record GitAutoFetchEndedMessage(string Path) : IBridgeMessage
{
    public string Type => "git.autoFetchEnded";
}

public sealed record FilesGitMarksMessage(string? Root, SerializedJson Marks) : IBridgeMessage
{
    public string Type => "files.gitMarks";
}

[JsonSerializable(typeof(GitStateModel))]
[JsonSerializable(typeof(IReadOnlyList<GitPathMarkModel>))]
[JsonSerializable(typeof(GitStateMessage))]
[JsonSerializable(typeof(GitStateFailedMessage))]
[JsonSerializable(typeof(GitChangedMessage))]
[JsonSerializable(typeof(GitHistoryMessage))]
[JsonSerializable(typeof(GitReadMessage<GitDiffModel>))]
[JsonSerializable(typeof(GitReadMessage<GitConflictFileModel>))]
[JsonSerializable(typeof(GitReadMessage<GitCommitDetailsModel>))]
[JsonSerializable(typeof(GitDoneMessage))]
[JsonSerializable(typeof(GitPushRejectedMessage))]
[JsonSerializable(typeof(GitFailedMessage))]
[JsonSerializable(typeof(GitAutoFetchStartedMessage))]
[JsonSerializable(typeof(GitAutoFetchEndedMessage))]
[JsonSerializable(typeof(FilesGitMarksMessage))]
public sealed partial class GitJsonContext : JsonSerializerContext;
