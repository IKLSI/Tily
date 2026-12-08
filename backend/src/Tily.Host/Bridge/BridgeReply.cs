using Tily.Core.Clone;
using Tily.Core.Git;
using Tily.Core.StatusLog;
using Tily.Core.Worktrees;

namespace Tily.Host.Bridge;

public static class BridgeReply
{
    public static void Post(Action<IBridgeMessage> post, Func<IBridgeMessage> answer, Func<string, IBridgeMessage> failure, Func<Exception, bool>? answerable = null)
    {
        try
        {
            post(answer());
        }
        catch (Exception exception) when (answerable?.Invoke(exception) ?? true)
        {
            post(failure(UserErrorMessage.Of(exception)));
        }
    }

    public static string? OutputOf(Exception exception) => exception switch
    {
        GitCommandException failure => failure.OutputOrNull,
        CloneException failure => failure.OutputOrNull,
        WorktreeException failure => failure.OutputOrNull,
        _ => null
    };
}
