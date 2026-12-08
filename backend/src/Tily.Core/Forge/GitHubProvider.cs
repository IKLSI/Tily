using System.Globalization;
using System.Text.Json;
using System.Text.Json.Nodes;

namespace Tily.Core.Forge;

public sealed class GitHubProvider(IForgeCommandRunner runner) : IForgeProvider
{
    private const string Fields = "number,title,state,isDraft,author,assignees,labels,headRefName,baseRefName,url,createdAt,updatedAt,reviewDecision,reviewRequests";

    public IReadOnlyList<MergeRequestModel> List(ForgeRemoteModel remote, string directory, MergeRequestQueryModel query)
    {
        List<string> arguments = ["pr", "list", "--repo", $"{remote.Host}/{remote.Project}", "--state", "open", "--limit", query.Limit.ToString(CultureInfo.InvariantCulture), "--json", Fields];
        if (query.SourceBranch is { } branch)
        {
            arguments.AddRange(["--head", branch]);
        }

        var output = runner.Run(ForgeKind.GitHub, directory, arguments);
        return output.Succeeded ? Parse(output.Output, remote.Host) : throw new ForgeException(ForgeErrors.Describe(remote, output));
    }

    public string? CurrentUser(ForgeRemoteModel remote, string directory)
    {
        var output = runner.Run(ForgeKind.GitHub, directory, ["api", "user", "--hostname", remote.Host, "--jq", ".login"]);
        var login = output.Output.Trim();
        return output.Succeeded && login.Length > 0 ? login : null;
    }

    public IReadOnlyList<ForgeUserModel> Members(ForgeRemoteModel remote, string directory) =>
        ForgeJson.ReadPages(remote, page => Api(remote, directory, $"{Repository(remote)}/assignees?{ForgeJson.PageQuery(page)}"), Member)
            .OrderBy(user => user.Login, StringComparer.OrdinalIgnoreCase)
            .ToList();

    public IReadOnlyList<ForgeLabelModel> Labels(ForgeRemoteModel remote, string directory) =>
        ForgeJson.ReadPages(remote, page => Api(remote, directory, $"{Repository(remote)}/labels?{ForgeJson.PageQuery(page)}"), Label);

    public string? DefaultBranch(ForgeRemoteModel remote, string directory)
    {
        var output = Api(remote, directory, Repository(remote), "--jq", ".default_branch");
        var branch = output.Output.Trim();
        return output.Succeeded && branch.Length > 0 ? branch : throw new ForgeException(ForgeErrors.Describe(remote, output));
    }

    public MergeRequestCreatedModel Create(ForgeRemoteModel remote, string directory, MergeRequestInputModel input)
    {
        var body = ForgeJson.Serialize(new JsonObject { ["title"] = input.Title, ["body"] = input.Description, ["head"] = input.SourceBranch, ["base"] = input.TargetBranch, ["draft"] = input.Draft });
        var output = Send(remote, directory, $"{Repository(remote)}/pulls", "POST", body);
        if (!output.Succeeded)
        {
            throw new ForgeException(ForgeErrors.DescribeRequest(remote, output));
        }

        var (number, url) = ForgeJson.ReadObject(output.Output, remote.Host, root => (ForgeJson.Number(root, "number"), ForgeJson.Text(root, "html_url")));
        if (number <= 0)
        {
            throw new ForgeException(ForgeErrors.Unreadable(remote.Host));
        }

        var warnings = WarningsOf(
            () => [AssignIssue(remote, directory, number, input)],
            () => [RequestReviewers(remote, directory, number, input.Reviewers, "POST", "Reviewers non ajoutés")]);
        return new MergeRequestCreatedModel(number, $"#{number}", url, warnings, ForgeKind.GitHub);
    }

    private string? AssignIssue(ForgeRemoteModel remote, string directory, int number, MergeRequestInputModel input)
    {
        var issue = new JsonObject();
        if (input.Assignee is { } assignee)
        {
            issue["assignees"] = ForgeJson.Strings([assignee]);
        }

        if (input.Labels.Count > 0)
        {
            issue["labels"] = ForgeJson.Strings(input.Labels);
        }

        if (issue.Count == 0)
        {
            return null;
        }

        var applied = Send(remote, directory, $"{Repository(remote)}/issues/{number}", "PATCH", ForgeJson.Serialize(issue));
        return applied.Succeeded ? null : $"Assigné et labels non appliqués : {ForgeErrors.DescribeRequest(remote, applied)}";
    }

    public MergeRequestDetailModel Get(ForgeRemoteModel remote, string directory, int number)
    {
        var output = runner.Run(ForgeKind.GitHub, directory, ["pr", "view", number.ToString(CultureInfo.InvariantCulture), "--repo", $"{remote.Host}/{remote.Project}", "--json", $"{Fields},body"]);
        if (!output.Succeeded)
        {
            throw new ForgeException(ForgeErrors.Describe(remote, output));
        }

        return ForgeJson.ReadObject(output.Output, remote.Host, root =>
        {
            var item = Read(root);
            if (item.Number <= 0)
            {
                throw new ForgeException(ForgeErrors.Unreadable(remote.Host));
            }

            var reviewers = ForgeJson.Items(root, "reviewRequests").Select(request => ForgeJson.Text(request, "login")).Where(login => login.Length > 0).ToList();
            return new MergeRequestDetailModel(item, item.Title, ForgeJson.Text(root, "body"), reviewers);
        });
    }

    public MergeRequestUpdatedModel Update(ForgeRemoteModel remote, string directory, MergeRequestChangesModel changes)
    {
        var number = changes.Number;
        PatchPull(remote, directory, changes);
        var warnings = WarningsOf(
            () => [PatchIssue(remote, directory, changes)],
            () =>
            [
                RequestReviewers(remote, directory, number, changes.RemovedReviewers, "DELETE", "Reviewers non retirés"),
                RequestReviewers(remote, directory, number, changes.AddedReviewers, "POST", "Reviewers non ajoutés")
            ],
            () => [changes.DraftChanged && !changes.Close ? SetDraft(remote, directory, number, changes.Edited.Draft) : null]);
        return new MergeRequestUpdatedModel(number, $"#{number}", changes.Close, warnings, ForgeKind.GitHub);
    }

    private void PatchPull(ForgeRemoteModel remote, string directory, MergeRequestChangesModel changes)
    {
        var edited = changes.Edited;
        var pull = new JsonObject();
        if (changes.TitleChanged)
        {
            pull["title"] = edited.Title;
        }

        if (changes.DescriptionChanged)
        {
            pull["body"] = edited.Description;
        }

        if (changes.TargetChanged)
        {
            pull["base"] = edited.TargetBranch;
        }

        if (changes.Close)
        {
            pull["state"] = "closed";
        }

        if (pull.Count == 0)
        {
            return;
        }

        var output = Send(remote, directory, $"{Repository(remote)}/pulls/{changes.Number}", "PATCH", ForgeJson.Serialize(pull));
        if (!output.Succeeded)
        {
            throw new ForgeException(ForgeErrors.DescribeRequest(remote, output));
        }
    }

    private string? PatchIssue(ForgeRemoteModel remote, string directory, MergeRequestChangesModel changes)
    {
        var edited = changes.Edited;
        var issue = new JsonObject();
        if (changes.AssigneeChanged)
        {
            issue["assignees"] = ForgeJson.Strings(edited.Assignee is { } assignee ? [assignee] : []);
        }

        if (changes.LabelsChanged)
        {
            issue["labels"] = ForgeJson.Strings(edited.Labels);
        }

        if (issue.Count == 0)
        {
            return null;
        }

        var applied = Send(remote, directory, $"{Repository(remote)}/issues/{changes.Number}", "PATCH", ForgeJson.Serialize(issue));
        return applied.Succeeded ? null : $"Assigné et labels non modifiés : {ForgeErrors.DescribeRequest(remote, applied)}";
    }

    private string? SetDraft(ForgeRemoteModel remote, string directory, int number, bool draft)
    {
        List<string> arguments = ["pr", "ready", number.ToString(CultureInfo.InvariantCulture), "--repo", $"{remote.Host}/{remote.Project}"];
        if (draft)
        {
            arguments.Add("--undo");
        }

        var ready = runner.Run(ForgeKind.GitHub, directory, arguments);
        return ready.Succeeded ? null : $"{(draft ? "Passage en brouillon impossible" : "Passage en prête pour la revue impossible")} : {ForgeErrors.Describe(remote, ready)}";
    }

    private static List<string> WarningsOf(params Func<IEnumerable<string?>>[] steps)
    {
        var running = steps.Select(step => Task.Run(() => step().OfType<string>().ToList())).ToArray();
        Task.WhenAll(running).GetAwaiter().GetResult();
        return running.SelectMany(step => step.Result).ToList();
    }

    public static IReadOnlyList<MergeRequestModel> Parse(string json, string host) => ForgeJson.ParseArray(json, host, Read);

    private static string Repository(ForgeRemoteModel remote) => $"repos/{remote.Project}";

    private ForgeOutputModel Api(ForgeRemoteModel remote, string directory, string path, params string[] options) =>
        runner.Run(ForgeKind.GitHub, directory, ["api", "--hostname", remote.Host, path, .. options]);

    private ForgeOutputModel Send(ForgeRemoteModel remote, string directory, string path, string method, string body) =>
        runner.Run(ForgeKind.GitHub, directory, ["api", "--hostname", remote.Host, path, "--method", method, "--input", "-"], body);

    private string? RequestReviewers(ForgeRemoteModel remote, string directory, int number, IReadOnlyList<string> reviewers, string method, string failure)
    {
        if (reviewers.Count == 0)
        {
            return null;
        }

        var output = Send(remote, directory, $"{Repository(remote)}/pulls/{number}/requested_reviewers", method, ForgeJson.Serialize(new JsonObject { ["reviewers"] = ForgeJson.Strings(reviewers) }));
        return output.Succeeded ? null : $"{failure} : {ForgeErrors.DescribeRequest(remote, output)}";
    }

    private static ForgeUserModel? Member(JsonElement user)
    {
        var member = ForgeJson.User(user, "login");
        return member.Login.Length > 0 ? member : null;
    }

    private static ForgeLabelModel? Label(JsonElement label)
    {
        var name = ForgeJson.Text(label, "name");
        var color = ForgeJson.Text(label, "color");
        return name.Length > 0 ? new ForgeLabelModel(name, color.Length > 0 ? $"#{color.TrimStart('#')}" : string.Empty, ForgeJson.Text(label, "description")) : null;
    }

    private static MergeRequestModel Read(JsonElement item)
    {
        var number = ForgeJson.Number(item, "number");
        return new MergeRequestModel(
            number,
            $"#{number}",
            ForgeJson.Text(item, "title"),
            StateOf(ForgeJson.Text(item, "state")),
            ForgeJson.Flag(item, "isDraft"),
            ReviewOf(ForgeJson.Text(item, "reviewDecision")),
            item.TryGetProperty("author", out var author) ? ForgeJson.User(author, "login") : new ForgeUserModel(string.Empty, string.Empty),
            ForgeJson.Items(item, "assignees").Select(user => ForgeJson.User(user, "login")).ToList(),
            ForgeJson.Items(item, "reviewRequests").Select(Reviewer).Where(user => user.Login.Length > 0).ToList(),
            ForgeJson.Items(item, "labels").Select(label => ForgeJson.Text(label, "name")).Where(name => name.Length > 0).ToList(),
            ForgeJson.Text(item, "headRefName"),
            ForgeJson.Text(item, "baseRefName"),
            ForgeJson.Text(item, "url"),
            ForgeJson.Date(item, "createdAt"),
            ForgeJson.Date(item, "updatedAt"));
    }

    private static ForgeUserModel Reviewer(JsonElement request)
    {
        var user = ForgeJson.User(request, "login");
        if (user.Login.Length > 0)
        {
            return user;
        }

        var team = ForgeJson.Text(request, "slug");
        return new ForgeUserModel(team, ForgeJson.Text(request, "name") is { Length: > 0 } name ? name : team);
    }

    private static MergeRequestState StateOf(string state) => state switch
    {
        "MERGED" => MergeRequestState.Merged,
        "CLOSED" => MergeRequestState.Closed,
        _ => MergeRequestState.Open
    };

    private static MergeRequestReview ReviewOf(string decision) => decision switch
    {
        "APPROVED" => MergeRequestReview.Approved,
        "CHANGES_REQUESTED" => MergeRequestReview.ChangesRequested,
        "REVIEW_REQUIRED" => MergeRequestReview.ReviewRequired,
        _ => MergeRequestReview.None
    };
}
