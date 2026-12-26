import { runtimeConfig } from '../../config/runtime';

const PROJECT_PREFIX: RegExp = /{project_prefix}/i;
const IAM_PREFIX: RegExp = /{iam_prefix}/i;

export function getRealUrl(url: string): string {
    const { adminApiRoot } = runtimeConfig;
    const iamApi = window.config?.iamApi;

    if (/^https?:\/\//i.test(url)) return url;
    if (PROJECT_PREFIX.test(url))
        return url.replace(PROJECT_PREFIX, adminApiRoot);
    if (IAM_PREFIX.test(url))
        return iamApi == null ? url : url.replace(IAM_PREFIX, iamApi);
    if (url.includes(adminApiRoot) || (iamApi != null && url.includes(iamApi)))
        return url;
    return adminApiRoot + url;
}

