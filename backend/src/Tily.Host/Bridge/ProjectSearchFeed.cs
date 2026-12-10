using Tily.Core.Files;
using Tily.Core.Git;
using Tily.Core.StatusLog;

namespace Tily.Host.Bridge;

internal static class ProjectSearchFeed
{
    public static void Post(Action<IBridgeMessage> post, int request, string folder, string query, ProjectSearchOptionsModel options, CancellationToken cancellation)
    {
        if (cancellation.IsCancellationRequested)
        {
            return;
        }

        try
        {
            var result = ProjectSearch.Search(new GitRunner(), folder, query, options, cancellation);
            post(new FilesGrepResultMessage(request, folder, result.Root, result.Matches, result.Truncated, null));
        }
        catch (OperationCanceledException)
        {
        }
        catch (Exception exception)
        {
            post(new FilesGrepResultMessage(request, folder, folder, [], false, UserErrorMessage.Of(exception)));
        }
    }
}
